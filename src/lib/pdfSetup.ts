import * as pdfjsLib from "pdfjs-dist";
// @ts-ignore – Vite ?url import returns a string URL to the bundled asset
import pdfjsWorkerUrl from "pdfjs-dist/build/pdf.worker.min.js?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

export { pdfjsLib };
