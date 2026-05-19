// types.ts or wherever FileEntry is defined:
interface FileEntry {
  id: number;
  name: string;
  path: string;
  createdAt: string;
  lastViewed: string | null;
  thumbnailPath: string | null;
}