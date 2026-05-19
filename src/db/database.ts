import { generateThumbnail } from "@/utils/thumbnail";
import { invoke } from "@tauri-apps/api/core";
import { appDataDir, join } from "@tauri-apps/api/path";
import { exists, mkdir } from "@tauri-apps/plugin-fs";
import Database from "@tauri-apps/plugin-sql";
const THUMBNAIL_DIR = "D:\\projects\\pdf\\thumbnails"; // or derive from settings

let dbInstance: Database | null = null; // ← add this
const getDb = async (): Promise<Database> => {
  if (dbInstance) return dbInstance; // singleton — reuse the connection

  const appData = await appDataDir();
  const dbDir = await join(appData, "data");

  if (!(await exists(dbDir))) {
    await mkdir(dbDir, { recursive: true });
  }

  dbInstance = await Database.load(`sqlite:${await join(dbDir, "mydb.db")}`);
  return dbInstance;
};
async function initDatabase(){
  if (dbInstance) return dbInstance; // ← add this

 
  const db = await getDb()
  await db.execute(`
    CREATE TABLE IF NOT EXISTS pdfs(
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      path TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      lastViewed TEXT,
      bookmarked INTEGER DEFAULT 0 ,
       thumbnailPath TEXT 
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS settings(
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  await db.execute(`
    INSERT OR IGNORE INTO settings (key, value) VALUES 
    ('search_directory', 'D:\\projects\\pdf\\samples'),
    ('set_default', 'false');
  `);

  console.log("Database initialized successfully");
  dbInstance = db; // ← cache before returning
  return db;
}

async function createPDF(name:string,path:string,createdAt:string){
    const db = await initDatabase();
    await db.execute(`
        INSERT INTO pdfs (name,path,createdAt) VALUES($1,$2,$3)
        `,[name,path,createdAt])

console.log("PDF inserted successfully");

    }


    async function pdfExistOrNot(path:string){
const db = await initDatabase();

try{
    const result = await db.select<{ "EXISTS(SELECT 1 FROM pdfs WHERE path = $1)": number }[]>("SELECT EXISTS(SELECT 1 FROM pdfs WHERE path = $1)",[path])
    const row =  result[0]
    const exists = Object.values(row)[0];
    return exists ===1;
}catch(err){
    console.error("Error:checking existing",err);
    return false
    
}

    }


async function scanNew() {
  const settings = await getSettings();
  const folderPath = settings.search_directory;
  const thumbnailDir = THUMBNAIL_DIR;

  const filePaths: any[] = await invoke("scan_folder", { path: folderPath });
  const entries = filePaths
    .filter(p => p.path.endsWith(".pdf"))
    .map((e) => ({
      name: e.path.split(/[\\/]/).pop() || "Unknown",
      fullPath: e.path,
      createdAt: new Date(e.created_at * 1000)
    }));

  for (const e of entries) {  // ← use for...of instead of .map for async
    const exists = await pdfExistOrNot(e.fullPath);
    if (!exists) {
      console.log("Inserting:", e.name);
      await createPDF(e.name, e.fullPath, e.createdAt.toDateString());
      
      // Get the inserted id
      const db = await initDatabase();
      const rows = await db.select<{ id: number }[]>(
        `SELECT id FROM pdfs WHERE path = $1`, [e.fullPath]
      );
      const id = rows[0]?.id;

      if (id) {
        console.log("Generating thumbnail for:", e.name);
        const thumbnailPath = await generateThumbnail(e.fullPath, thumbnailDir);
        await saveThumbnailPath(id, thumbnailPath);
      }
    }
  }
}
async function saveThumbnailPath(id: number, thumbnailPath: string) {
  const db = await initDatabase();
  await db.execute(`UPDATE pdfs SET thumbnailPath = $1 WHERE id = $2`, [thumbnailPath, id]);
}
async function getAllPDF():Promise<FileEntry[]> {
    const db = await initDatabase();

  const allPDF = await db.select<FileEntry[]>(`SELECT * FROM pdfs`);
    console.log("allPDF:", allPDF);
    return allPDF
}


async function changeLastViewed(id:number){

    const db = await initDatabase()
try{
  console.log("updating last viewed");
  const exactTimestamp = new Date().toISOString();
    await db.execute(`UPDATE pdfs SET lastViewed = $1 WHERE id= $2`,[exactTimestamp,id])
}catch{

  console.error("error updating last vieweed")
}
}



 async function getSettings() {
    const db = await initDatabase();
    const rows = await db.select<{ key: string; value: string }[]>("SELECT * FROM settings");
    
    // Map array of rows into a clean JavaScript object: { search_directory: "...", set_default: "false" }
    return rows.reduce((acc, row) => {
        acc[row.key] = row.value;
        return acc;
    }, {} as Record<string, string>);
}

 async function updateSetting(key: string, value: string) {
    const db = await initDatabase();
    await db.execute(`
        INSERT INTO settings (key, value) 
        VALUES ($1, $2)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value;
    `, [key, value]);
}


const getThumbnailsDir = async (): Promise<string> => {
  const appData = await appDataDir();
  const thumbDir = await join(appData, "thumbnails");
  
  if (!(await exists(thumbDir))) {
    await mkdir(thumbDir, { recursive: true });
  }
  
  return thumbDir;
};
    export{initDatabase,createPDF,pdfExistOrNot,scanNew,getAllPDF,changeLastViewed,getSettings,updateSetting,getThumbnailsDir}