// types.ts or wherever FileEntry is defined:
interface FileEntry {
  id: number;
  name: string;
  path: string;
  createdAt: string;
  modifiedAt: string | null;
  lastViewed: string | null;
  thumbnailPath: string | null;
  sizeBytes: number;
  deleted: number; // 0 = active, 1 = soft-deleted
  tags: string;    // comma-separated tag list
}

interface ScanFolder {
  id: number;
  path: string;
  allowed: number; // 1 = allowed, 0 = blocked
}

interface ScanProgress {
  currentFile: string;
  totalFound: number;
  done: boolean;
}

interface FileMeta {
  path: string;
  name: string;
  sizeBytes: number;
  createdAt: number | null;  // unix seconds
  modifiedAt: number | null; // unix seconds
}

interface FilterOptions {
  search?: string;
  sortBy?: 'name' | 'size' | 'createdAt' | 'modifiedAt' | 'lastViewed';
  sortDir?: 'asc' | 'desc';
  tag?: string;
  folder?: string;
  deleted?: boolean;
  minSizeBytes?: number;
  maxSizeBytes?: number;
}

interface FolderTreeNode {
  path: string;
  name: string;
  children: FolderTreeNode[];
  files: FileEntry[];
}

interface TabEntry {
  id: number;
  path: string;
  name: string;
  split: string;
}

enum TabState {ViewState, ListState}

interface ListState {
  files: FileEntry[];
}

interface ViewState {
  file: FileEntry;
}

interface TabData {
  state: TabState;
  data: FileEntry[] | FileEntry;
}

interface SpaceData {
  id: string;
  name: string;
  openedFiles: FileEntry[];
}