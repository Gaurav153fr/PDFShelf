// lib/layout/contentType.ts

import { PaneContentType } from "@/types/Layout";


const PDF_EXTS = new Set([".pdf"]);
// const CODE_EXTS = new Set([
//   ".ts", ".tsx", ".js", ".jsx", ".json", ".md",
//   ".py", ".rs", ".go", ".css", ".html", ".yaml", ".toml",
// ]);

export function getContentType(filePath: string): PaneContentType {
  const ext = filePath.slice(filePath.lastIndexOf(".")).toLowerCase();
  if (PDF_EXTS.has(ext)) return "pdf";
  return "code"; // default everything else to editor
}

// Monaco language from extension
export function getMonacoLanguage(filePath: string): string {
  const ext = filePath.slice(filePath.lastIndexOf(".")).toLowerCase();
  const map: Record<string, string> = {
    ".ts": "typescript", ".tsx": "typescriptreact",
    ".js": "javascript",  ".jsx": "javascriptreact",
    ".json": "json",       ".md": "markdown",
    ".py": "python",       ".rs": "rust",
    ".go": "go",           ".css": "css",
    ".html": "html",       ".yaml": "yaml",
    ".toml": "toml",
  };
  return map[ext] ?? "plaintext";
}