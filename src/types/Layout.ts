// lib/layout/types.ts
export type PaneId = string;
export type SplitDir = "horizontal" | "vertical";

export interface FileTab {
  path: string;           // e.g. "/docs/report.pdf" or "/src/main.ts"
  label: string;          // basename
}

export interface PaneState {
  id: PaneId;
  tabs: FileTab[];
  activeTabPath: string | null;
}

export type PaneContentType = "pdf" | "code";

// Layout is just flat — 1 pane, or 2 panes in a split
export type LayoutMode =
  | { type: "single"; paneId: PaneId }
  | { type: "split"; dir: SplitDir; ratio: number; first: PaneId; second: PaneId };