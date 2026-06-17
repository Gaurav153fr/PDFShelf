import { generateThumbnail } from "@/utils/thumbnail";
import { invoke } from "@tauri-apps/api/core";
import { appDataDir, join } from "@tauri-apps/api/path";
import { exists, mkdir } from "@tauri-apps/plugin-fs";
import Database from "@tauri-apps/plugin-sql";

let dbInstance: Database | null = null;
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

async function initDatabase() {
  if (dbInstance) return dbInstance;
  const db = await getDb();
  
  await db.execute(`
    CREATE TABLE IF NOT EXISTS pdfs(
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      path TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      lastViewed TEXT,
      bookmarked INTEGER DEFAULT 0,
      thumbnailPath TEXT
    )
  `);

  // Migrations: Add new columns if they don't exist
  try { await db.execute(`ALTER TABLE pdfs ADD COLUMN size_bytes INTEGER DEFAULT 0`); } catch (e) { /* ignores if exists */ }
  try { await db.execute(`ALTER TABLE pdfs ADD COLUMN modified_at TEXT`); } catch (e) { /* ignores if exists */ }
  try { await db.execute(`ALTER TABLE pdfs ADD COLUMN deleted INTEGER DEFAULT 0`); } catch (e) { /* ignores if exists */ }
  try { await db.execute(`ALTER TABLE pdfs ADD COLUMN tags TEXT DEFAULT ''`); } catch (e) { /* ignores if exists */ }

  await db.execute(`
    CREATE TABLE IF NOT EXISTS settings(
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS scan_folders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      path TEXT NOT NULL UNIQUE,
      allowed INTEGER NOT NULL DEFAULT 1
    );
  `);

  await db.execute(`
    INSERT OR IGNORE INTO settings (key, value) VALUES 
    ('set_default', 'false');
  `);

  console.log("Database initialized successfully");
  dbInstance = db; // cache before returning
  return db;
}

// ── CRUD Operations ─────────────────────────────────────────────────────────

async function createPDF(name: string, path: string, createdAt: string, modifiedAt: string | null, sizeBytes: number) {
  const db = await initDatabase();
  await db.execute(
    `INSERT INTO pdfs (name, path, createdAt, modified_at, size_bytes) VALUES($1, $2, $3, $4, $5)`,
    [name, path, createdAt, modifiedAt, sizeBytes]
  );
}

async function pdfExistOrNot(path: string) {
  const db = await initDatabase();
  try {
    const result = await db.select<{ "EXISTS(SELECT 1 FROM pdfs WHERE path = $1)": number }[]>(
      "SELECT EXISTS(SELECT 1 FROM pdfs WHERE path = $1)",
      [path]
    );
    const row = result[0];
    const exists = Object.values(row)[0];
    return exists === 1;
  } catch (err) {
    console.error("Error:checking existing", err);
    return false;
  }
}

// ── Scanning ──────────────────────────────────────────────────────────────

async function triggerAsyncScan() {
  const db = await initDatabase();
  const scanFolders = await db.select<ScanFolder[]>("SELECT * FROM scan_folders");
  
  const allowedPaths = scanFolders.filter(f => f.allowed === 1).map(f => f.path);
  const blockedPaths = scanFolders.filter(f => f.allowed === 0).map(f => f.path);
  
  // If no allowed folders, nothing to do
  if (allowedPaths.length === 0) return;

  const settings = await getSettings();
  const experimentalFileTypes = settings['experimental_file_types'] === 'true';

  // This command is async and runs in the background. It will emit 'scan-progress' events.
  const filePaths: any[] = await invoke("scan_folders_async", {
    allowedPaths,
    blockedPaths,
    experimentalFileTypes,
  });

  const thumbnailDir = await getThumbnailsDir();

  for (const e of filePaths) {
    const exists = await pdfExistOrNot(e.path);
    if (!exists) {
      console.log("Inserting:", e.name);
      const createdStr = e.created_at ? new Date(e.created_at * 1000).toISOString() : new Date().toISOString();
      const modifiedStr = e.modified_at ? new Date(e.modified_at * 1000).toISOString() : null;
      
      await createPDF(e.name, e.path, createdStr, modifiedStr, e.size_bytes);
      
      const rows = await db.select<{ id: number }[]>(
        `SELECT id FROM pdfs WHERE path = $1`, [e.path]
      );
      const id = rows[0]?.id;

      if (id) {
        console.log("Generating thumbnail for:", e.name);
        try {
          const thumbnailPath = await generateThumbnail(e.path, thumbnailDir);
          await saveThumbnailPath(id, thumbnailPath);
        } catch (err) {
          console.error("Failed to generate thumbnail for", e.path, err);
        }
      }
    }
  }
}

// Keep legacy scanNew for backward compatibility if needed, but it should just trigger the async one
async function scanNew() {
  await triggerAsyncScan();
}

async function saveThumbnailPath(id: number, thumbnailPath: string) {
  const db = await initDatabase();
  await db.execute(`UPDATE pdfs SET thumbnailPath = $1 WHERE id = $2`, [thumbnailPath, id]);
}

// ── Fetching & Filtering ────────────────────────────────────────────────────

async function getAllPDF(): Promise<FileEntry[]> {
  const db = await initDatabase();
  const allPDF = await db.select<any[]>(`SELECT * FROM pdfs WHERE deleted = 0`);
  return mapDBRowsToFiles(allPDF);
}

async function getAllPDFFiltered(opts: FilterOptions = {}): Promise<FileEntry[]> {
  const db = await initDatabase();
  
  let query = `SELECT * FROM pdfs WHERE 1=1`;
  const params: any[] = [];
  
  if (opts.deleted) {
    query += ` AND deleted = 1`;
  } else {
    query += ` AND deleted = 0`;
  }

  if (opts.search) {
    query += ` AND name LIKE '%' || $${params.length + 1} || '%'`;
    params.push(opts.search);
  }

  if (opts.tag) {
    query += ` AND tags LIKE '%' || $${params.length + 1} || '%'`;
    params.push(opts.tag);
  }

  if (opts.folder) {
    query += ` AND path LIKE $${params.length + 1} || '%'`;
    params.push(opts.folder);
  }

  if (opts.minSizeBytes) {
    query += ` AND size_bytes >= $${params.length + 1}`;
    params.push(opts.minSizeBytes);
  }

  if (opts.maxSizeBytes) {
    query += ` AND size_bytes <= $${params.length + 1}`;
    params.push(opts.maxSizeBytes);
  }

  if (opts.sortBy) {
    const dir = opts.sortDir === 'desc' ? 'DESC' : 'ASC';
    switch (opts.sortBy) {
      case 'name': query += ` ORDER BY name ${dir}`; break;
      case 'size': query += ` ORDER BY size_bytes ${dir}`; break;
      case 'createdAt': query += ` ORDER BY createdAt ${dir}`; break;
      case 'modifiedAt': query += ` ORDER BY modified_at ${dir}`; break;
      case 'lastViewed': query += ` ORDER BY lastViewed ${dir}`; break;
    }
  }

  const rows = await db.select<any[]>(query, params);
  return mapDBRowsToFiles(rows);
}

function mapDBRowsToFiles(rows: any[]): FileEntry[] {
  return rows.map(r => ({
    id: r.id,
    name: r.name,
    path: r.path,
    createdAt: r.createdAt,
    modifiedAt: r.modified_at,
    lastViewed: r.lastViewed,
    thumbnailPath: r.thumbnailPath,
    sizeBytes: r.size_bytes,
    deleted: r.deleted,
    tags: r.tags || '',
    bookmarked: r.bookmarked || 0
  }));
}

// ── Updates & Deletions ─────────────────────────────────────────────────────

async function changeLastViewed(id: number) {
  const db = await initDatabase();
  try {
    const exactTimestamp = new Date().toISOString();
    await db.execute(`UPDATE pdfs SET lastViewed = $1 WHERE id= $2`, [exactTimestamp, id]);
  } catch (err) {
    console.error("error updating last viewed", err);
  }
}

async function softDeletePDF(id: number) {
  const db = await initDatabase();
  await db.execute(`UPDATE pdfs SET deleted = 1 WHERE id = $1`, [id]);
}

async function restorePDF(id: number) {
  const db = await initDatabase();
  await db.execute(`UPDATE pdfs SET deleted = 0 WHERE id = $1`, [id]);
}

async function permanentlyDeletePDF(id: number) {
  const db = await initDatabase();
  await db.execute(`DELETE FROM pdfs WHERE id = $1`, [id]);
}

async function updateTags(id: number, tags: string) {
  const db = await initDatabase();
  await db.execute(`UPDATE pdfs SET tags = $1 WHERE id = $2`, [tags, id]);
}

async function toggleBookmark(id: number, currentStatus: number) {
  const db = await initDatabase();
  const nextStatus = currentStatus === 1 ? 0 : 1;
  await db.execute(`UPDATE pdfs SET bookmarked = $1 WHERE id = $2`, [nextStatus, id]);
}

async function clearDatabase() {
  const db = await initDatabase();
  await db.execute(`DROP TABLE IF EXISTS pdfs`);
  await db.execute(`DROP TABLE IF EXISTS scan_folders`);
  await db.execute(`DROP TABLE IF EXISTS settings`);
  dbInstance = null; // reset connection so it re-initializes
  await initDatabase();
}

// ── Settings & Scan Folders ─────────────────────────────────────────────────

async function getSettings() {
  const db = await initDatabase();
  const rows = await db.select<{ key: string; value: string }[]>("SELECT * FROM settings");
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

async function getScanFolders(): Promise<ScanFolder[]> {
  const db = await initDatabase();
  return await db.select<ScanFolder[]>("SELECT * FROM scan_folders");
}

async function addScanFolder(path: string, allowed: number = 1) {
  const db = await initDatabase();
  await db.execute(`
    INSERT INTO scan_folders (path, allowed) VALUES ($1, $2)
    ON CONFLICT(path) DO UPDATE SET allowed = excluded.allowed
  `, [path, allowed]);
}

async function removeScanFolder(id: number) {
  const db = await initDatabase();
  await db.execute(`DELETE FROM scan_folders WHERE id = $1`, [id]);
}

// ── Thumbnails ──────────────────────────────────────────────────────────────

const getThumbnailsDir = async (): Promise<string> => {
  const appData = await appDataDir();
  const thumbDir = await join(appData, "thumbnails");
  
  if (!(await exists(thumbDir))) {
    await mkdir(thumbDir, { recursive: true });
  }
  
  return thumbDir;
};

export {
  initDatabase,
  createPDF,
  pdfExistOrNot,
  scanNew,
  triggerAsyncScan,
  getAllPDF,
  getAllPDFFiltered,
  changeLastViewed,
  softDeletePDF,
  restorePDF,
  permanentlyDeletePDF,
  updateTags,
  toggleBookmark,
  clearDatabase,
  getSettings,
  updateSetting,
  getScanFolders,
  addScanFolder,
  removeScanFolder,
  getThumbnailsDir
};