import { useEffect, useState } from "react";
import { initDatabase, getThumbnailsDir } from "@/db/database";
import { generateThumbnail } from "@/utils/thumbnail";

async function saveThumbnailPath(id: number, thumbnailPath: string) {
  const db = await initDatabase();
  await db.execute(`UPDATE pdfs SET thumbnailPath = $1 WHERE id = $2`, [thumbnailPath, id]);
}

function PdfCover({ filePath, thumbnailPath, id }: { 
  filePath: string, 
  thumbnailPath: string | null, 
  id: number 
}) {
  const [imgUrl, setImgUrl] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const { readFile, exists } = await import("@tauri-apps/plugin-fs");
      let finalPath = thumbnailPath;

      // Check if stored path actually exists on disk
      if (finalPath) {
        try {
          const fileExists = await exists(finalPath);
          if (!fileExists) {
            console.log("Stored thumbnail missing, regenerating:", finalPath);
            finalPath = null;
          }
        } catch {
          finalPath = null;
        }
      }

      // Generate if missing or stale
      if (!finalPath) {
        try {
          console.log("Generating thumbnail for:", filePath);
          const thumbDir = await getThumbnailsDir();
          finalPath = await generateThumbnail(filePath, thumbDir);
          await saveThumbnailPath(id, finalPath);
        } catch (err) {
          console.error("Failed to generate thumbnail:", err);
          return;
        }
      }

      // Read the PNG and create blob URL
      try {
        const data = await readFile(finalPath);
        const blob = new Blob([data], { type: "image/png" });
        const url = URL.createObjectURL(blob);
        setImgUrl(url);
      } catch (err) {
        console.error("Failed to read thumbnail file:", err);
      }
    };

    load();

    return () => {
      if (imgUrl) URL.revokeObjectURL(imgUrl);
    };
  }, [filePath, thumbnailPath]);

  if (imgUrl) {
    return (
      <img
        src={imgUrl}
        style={{ width: "100%", borderRadius: "4px", objectFit: "cover" }}
      />
    );
  }

  return (
    <div style={{ width: "100%", height: "60px", background: "#1f2937", borderRadius: "4px", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <span style={{ color: "#6b7280", fontSize: "10px" }}>PDF</span>
    </div>
  );
}

export default PdfCover;