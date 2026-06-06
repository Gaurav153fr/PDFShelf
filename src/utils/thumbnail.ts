import { pdfjsLib } from "@/lib/pdfSetup";
import { readFile, writeFile, mkdir } from "@tauri-apps/plugin-fs";

  async function generateThumbnail(pdfPath: string, thumbnailDir: string): Promise<string> {
  await mkdir(thumbnailDir, { recursive: true }).catch(() => {});

  const safeName = pdfPath.replace(/[\\/:*?"<>|]/g, "_");
  const thumbnailPath = `${thumbnailDir}\\${safeName}.png`;

  const data = await readFile(pdfPath);
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const page = await pdf.getPage(1);

  // Render at a decent scale first
  const viewport = page.getViewport({ scale: 1.0 });
  const renderCanvas = document.createElement("canvas");
  const renderContext = renderCanvas.getContext("2d")!;
  renderCanvas.height = viewport.height;
  renderCanvas.width = viewport.width;
  await page.render({ canvasContext: renderContext, viewport }).promise;

  // ← Fixed size output canvas
  const THUMB_WIDTH = 120;
  const THUMB_HEIGHT = 160;

  const thumbCanvas = document.createElement("canvas");
  thumbCanvas.width = THUMB_WIDTH;
  thumbCanvas.height = THUMB_HEIGHT;
  const thumbContext = thumbCanvas.getContext("2d")!;

  // Fill background white first
  thumbContext.fillStyle = "#ffffff";
  thumbContext.fillRect(0, 0, THUMB_WIDTH, THUMB_HEIGHT);

  // Scale to fit while maintaining aspect ratio
  const scale = Math.min(THUMB_WIDTH / viewport.width, THUMB_HEIGHT / viewport.height);
  const scaledWidth = viewport.width * scale;
  const scaledHeight = viewport.height * scale;

  // Center it
  const offsetX = (THUMB_WIDTH - scaledWidth) / 2;
  const offsetY = (THUMB_HEIGHT - scaledHeight) / 2;

  thumbContext.drawImage(renderCanvas, offsetX, offsetY, scaledWidth, scaledHeight);

  // Save the fixed-size canvas
  const blob = await new Promise<Blob>((resolve) =>
    thumbCanvas.toBlob((b) => resolve(b!), "image/png")
  );
  const arrayBuffer = await blob.arrayBuffer();
  await writeFile(thumbnailPath, new Uint8Array(arrayBuffer));

  pdf.destroy(); // ← cleanup memory here
  return thumbnailPath;
}

export {generateThumbnail}