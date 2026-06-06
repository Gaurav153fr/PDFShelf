import { useEffect, useRef } from "react";
import { pdfjsLib } from "@/lib/pdfSetup";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { readFile } from "@tauri-apps/plugin-fs";
import { ScrollArea } from "./ui/scroll-area";

const PDFView = ({ path }: { path: string }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const renderTaskRef = useRef<RenderTask | null>(null); // ← track active render
  const pdfRef = useRef<PDFDocumentProxy | null>(null);

  useEffect(() => {
    if (!path || !containerRef.current) return;

    let cancelled = false;

    const renderPDF = async () => {
      try {
        console.log("Reading file:", path); // ← add this
        const fileData = await readFile(path);
        console.log("File read success, size:", fileData.byteLength); // ← add this
        const pdf: PDFDocumentProxy = await pdfjsLib.getDocument({
          data: fileData
        }).promise;
        pdfRef.current = pdf;
        console.log("PDF loaded, pages:", pdf.numPages); // ← add this
        //  containerRef.current.innerHTML = "";

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          if (cancelled) break;

          const page = await pdf.getPage(pageNum);
          const viewport = page.getViewport({ scale: 1.5 });

          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d");
          if (!context || cancelled) continue;

          canvas.height = viewport.height;
          canvas.width = viewport.width;
          canvas.className = "w-full mb-2 shadow-sm rounded";
          containerRef.current?.appendChild(canvas);

          // Cancel previous task if still running
          if (renderTaskRef.current) {
            renderTaskRef.current.cancel();
            renderTaskRef.current = null;
          }

          const renderTask = page.render({ canvasContext: context, viewport });
          renderTaskRef.current = renderTask;

          try {
            await renderTask.promise;
          } catch (err: any) {
            if (err?.name === "RenderingCancelledException") return; // ← expected, stop silently
            throw err;
          }

          renderTaskRef.current = null;
        }
      } catch (err) {
        console.error("Failed to render PDF:", err);
      }
    };

    renderPDF();

    return () => {
      cancelled = true;
      // Cancel any in-flight render task
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }
      if (pdfRef.current) {
        pdfRef.current.destroy();
        pdfRef.current = null;
      }
      if (containerRef.current) containerRef.current.innerHTML = "";
    };
  }, [path]);

  return (
    <ScrollArea className=" w-full   h-150 overflow-hidden">
      <div ref={containerRef} className="flex flex-col items-center" />
    </ScrollArea>
  );
};

export default PDFView;