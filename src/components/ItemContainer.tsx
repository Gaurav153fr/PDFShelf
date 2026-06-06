import { useCallback, useEffect, useRef, useState, useMemo } from 'react'
import ItemCard from './ItemCard'
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from './ui/select'
import { MinusIcon, PlusIcon, SettingsIcon, FolderTreeIcon, GridIcon, ListIcon, TrashIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonVariants } from './ui/button'
import { Button } from './ui/button'
import { ButtonGroup } from './ui/button-group'
import { Input } from './ui/input'
import { ScrollArea } from './ui/scroll-area'
import { getAllPDFFiltered } from '../db/database'
import { listen } from '@tauri-apps/api/event'

type ViewMode = 'grid' | 'list' | 'tree';

const ItemContainer = ({
  handleDragStart,
  handleDragEnd,
  handleDoubleClick,
}: {
  handleDragStart: (file: FileEntry, x: number, y: number) => void;
  handleDragEnd: (x: number, y: number) => void;
  handleDoubleClick?: (file: FileEntry) => void;
}) => {
  const [currentSelectedId, setCurrentSelectedId] = useState<number | null>(null);
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [treeNodes, setTreeNodes] = useState<FolderTreeNode[]>([]);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'size' | 'createdAt' | 'lastViewed'>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [tagFilter, setTagFilter] = useState('');
  const [showTrash, setShowTrash] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [rowCount, setRowCount] = useState(1);
  const [scanProgress, setScanProgress] = useState<ScanProgress | null>(null);

  // Stable ref for filters — loadData never changes identity
  const filtersRef = useRef({ search, sortBy, sortDir, tagFilter, showTrash, viewMode });
  useEffect(() => {
    filtersRef.current = { search, sortBy, sortDir, tagFilter, showTrash, viewMode };
  }, [search, sortBy, sortDir, tagFilter, showTrash, viewMode]);

  const loadData = useCallback(async () => {
    const { search, sortBy, sortDir, tagFilter, showTrash, viewMode } = filtersRef.current;
    try {
      const data = await getAllPDFFiltered({ search, sortBy, sortDir, tag: tagFilter, deleted: showTrash });
      setFiles(data);
      if (viewMode === 'tree') setTreeNodes(buildFolderTree(data));
    } catch (err) {
      console.error('Failed to load files', err);
    }
  }, []);

  // Reload when filters change
  useEffect(() => {
    loadData();
  }, [search, sortBy, sortDir, tagFilter, showTrash, viewMode]);

  // Scan progress listener
  useEffect(() => {
    const unlisten = listen<ScanProgress>('scan-progress', (event) => {
      setScanProgress(event.payload);
      if (event.payload.done) {
        setTimeout(() => setScanProgress(null), 3000);
        loadData();
      }
    });
    return () => { unlisten.then(f => f()); };
  }, [loadData]);

  const handleSorting = useCallback((value: string) => {
    const parts = value.split('-');
    setSortDir(parts[0] as 'asc' | 'desc');
    setSortBy(parts[1] as any);
  }, []);

  const handleSelect = useCallback((id: number) => {
    setCurrentSelectedId(id);
  }, []);

  // Memoized per-file double click to avoid inline arrow recreations
  const handleDoubleClickFile = useCallback((file: FileEntry) => {
    handleDoubleClick?.(file);
  }, [handleDoubleClick]);

  const renderedContent = useMemo(() => {
    if (files.length === 0) {
      return (
        <div className="flex h-32 items-center justify-center text-neutral-500 text-sm">
          {showTrash ? 'Trash is empty.' : 'No files found.'}
        </div>
      );
    }

    if (viewMode === 'tree') {
      return (
        <div className="p-4 flex flex-col gap-4">
          {treeNodes.map(node => (
            <div key={node.path} className="border border-white/10 rounded-lg bg-[#121218] p-3">
              <div className="text-xs font-mono text-indigo-300 mb-3 truncate border-b border-white/5 pb-2">
                📁 {node.path}
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${rowCount}, minmax(0, 1fr))`,
                  gap: '8px',
                }}
                className='relative'
              >
                {node.files.map(file => (
                  <ItemCard
                    key={file.id}
                    file={file}
                    isSelected={file.id === currentSelectedId}
                    onSelect={() => handleSelect(file.id)}
                    onDoubleClick={() => handleDoubleClickFile(file)}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                    onFileChanged={loadData}
                    mode="standard"
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (viewMode === 'list') {
      return (
        <div className="flex flex-col p-2 gap-1">
          {files.map(file => (
            <ItemCard
              key={file.id}
              file={file}
              isSelected={file.id === currentSelectedId}
              onSelect={() => handleSelect(file.id)}
              onDoubleClick={() => handleDoubleClickFile(file)}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onFileChanged={loadData}
              mode="compact"
            />
          ))}
        </div>
      );
    }

    // grid
    return (
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${rowCount}, minmax(0, 1fr))`,
          gap: '8px',
          padding: '12px',
        }}
        className='relative'
      >
        {files.map(file => (
          <ItemCard
            key={file.id}
            file={file}
            isSelected={file.id === currentSelectedId}
            onSelect={() => handleSelect(file.id)}
            onDoubleClick={() => handleDoubleClickFile(file)}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onFileChanged={loadData}
            mode="standard"
          />
        ))}
      </div>
    );
  }, [files, treeNodes, viewMode, rowCount, currentSelectedId, handleDragStart, handleDragEnd, loadData, handleSelect, handleDoubleClickFile, showTrash]);

  return (
    <div className='h-full w-full flex flex-col overflow-hidden bg-[#0a0a0c] text-white'>
      {/* Toolbar */}
      <div className="shrink-0 flex flex-col gap-3 px-4 pt-4 pb-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="flex items-center gap-2">
          <Input
            placeholder="Search files..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 bg-[#1a1a20] border-white/10 text-sm h-8"
          />
          <Link className={buttonVariants({ variant: 'outline', size: 'icon' }) + ' h-8 w-8'} to="/settings">
            <SettingsIcon className="w-4 h-4" />
          </Link>
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <Select onValueChange={handleSorting} defaultValue={`${sortDir}-${sortBy}`}>
            <SelectTrigger className="h-8 text-xs w-35 bg-[#1a1a20] border-white/10">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent className="bg-[#1a1a20] text-white border-white/10">
              <SelectGroup>
                <SelectLabel>Sort Descending</SelectLabel>
                <SelectItem value="desc-createdAt">Date Added (Newest)</SelectItem>
                <SelectItem value="desc-lastViewed">Last Opened</SelectItem>
                <SelectItem value="desc-size">Size (Largest)</SelectItem>
                <SelectLabel>Sort Ascending</SelectLabel>
                <SelectItem value="asc-name">Alphabetically</SelectItem>
                <SelectItem value="asc-size">Size (Smallest)</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          <Input
            placeholder="Filter by tag..."
            value={tagFilter}
            onChange={e => setTagFilter(e.target.value)}
            className="w-25 h-8 bg-[#1a1a20] border-white/10 text-xs"
          />

          <ButtonGroup orientation="horizontal" className="h-8">
            <Button variant={viewMode === 'grid' ? 'default' : 'outline'} size="icon" className="h-8 w-8" onClick={() => setViewMode('grid')}>
              <GridIcon className="w-4 h-4" />
            </Button>
            <Button variant={viewMode === 'list' ? 'default' : 'outline'} size="icon" className="h-8 w-8" onClick={() => setViewMode('list')}>
              <ListIcon className="w-4 h-4" />
            </Button>
            <Button variant={viewMode === 'tree' ? 'default' : 'outline'} size="icon" className="h-8 w-8" onClick={() => setViewMode('tree')}>
              <FolderTreeIcon className="w-4 h-4" />
            </Button>
          </ButtonGroup>

          {viewMode === 'grid' && (
            <ButtonGroup orientation="horizontal" className="h-8 ml-auto">
              <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setRowCount(Math.max(1, rowCount - 1))}>
                <MinusIcon className="w-3 h-3" />
              </Button>
              <Input className="w-8 h-8 text-center text-xs bg-transparent border-0" disabled value={rowCount} />
              <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setRowCount(Math.max(1, rowCount + 1))}>
                <PlusIcon className="w-3 h-3" />
              </Button>
            </ButtonGroup>
          )}

          <Button
            variant={showTrash ? 'destructive' : 'outline'}
            size="icon"
            className="h-8 w-8 ml-auto"
            onClick={() => setShowTrash(v => !v)}
            title="Toggle Trash"
          >
            <TrashIcon className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Scan Progress */}
      {scanProgress && !scanProgress.done && (
        <div className="px-4 py-2 bg-indigo-500/10 border-b border-indigo-500/20 text-xs flex justify-between items-center text-indigo-300">
          <div className="flex gap-2 items-center truncate">
            <div className="w-3 h-3 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
            <span className="truncate">Scanning: {scanProgress.currentFile || '...'}</span>
          </div>
          <span className="shrink-0">{scanProgress.totalFound} found</span>
        </div>
      )}

      {/* File list */}
      <ScrollArea className="flex-1 w-full overflow-hidden">
        {renderedContent}
      </ScrollArea>
    </div>
  );
};

export default ItemContainer;

function buildFolderTree(files: FileEntry[]): FolderTreeNode[] {
  const map = new Map<string, FolderTreeNode>();
  for (const f of files) {
    const dir = f.path.substring(0, f.path.lastIndexOf('\\')) || f.path.substring(0, f.path.lastIndexOf('/'));
    if (!map.has(dir)) {
      map.set(dir, { path: dir, name: dir.split(/[\\/]/).pop() || dir, children: [], files: [] });
    }
    map.get(dir)!.files.push(f);
  }
  return Array.from(map.values()).sort((a, b) => a.path.localeCompare(b.path));
}