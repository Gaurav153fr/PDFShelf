import { memo, useRef } from 'react';

import { ContextMenu, ContextMenuContent, ContextMenuGroup, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from './ui/context-menu';
import PdfCover from './PDFCover';
import { softDeletePDF, restorePDF, permanentlyDeletePDF, updateTags } from '../db/database';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { useState } from 'react';

type CardMode = 'standard' | 'compact';

const ItemCard = memo(({
  file, isSelected, onSelect, onDragStart, onDragEnd, onDoubleClick, onFileChanged, mode = 'standard',
}: {
  file: FileEntry;
  isSelected: boolean;
  onSelect: () => void;
  onDragStart: (file: FileEntry, x: number, y: number) => void;
  onDragEnd: (x: number, y: number) => void;
  onDoubleClick?: () => void;
  onFileChanged: () => void;
  mode?: CardMode;
}) => {
  const isCompact = mode === 'compact';
  const [showProperties, setShowProperties] = useState(false);

  // const rndRef = useRef<Rnd>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const fileInfoRef = useRef<HTMLDivElement>(null);
  const skeletonRef = useRef<HTMLDivElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);

  // const setDragging = (dragging: boolean) => {
  //   const card = cardRef.current;
  //   const info = fileInfoRef.current;
  //   const skeleton = skeletonRef.current;
  //   const cover = coverRef.current;
  //   if (!card) return;

  //   if (dragging) {
  //     card.style.borderStyle = 'dashed';
  //     card.style.borderColor = 'rgba(255,255,255,0.1)';
  //     card.style.background = 'rgba(255,255,255,0.05)';
  //     card.style.transform = 'scale(1.02)';
  //     card.style.cursor = 'grabbing';
  //     card.style.zIndex = '50';
  //     if (cover) cover.style.opacity = '0.2';
  //     if (info) info.style.display = 'none';
  //     if (skeleton) skeleton.style.display = 'flex';
  //   } else {
  //     card.style.borderStyle = 'solid';
  //     card.style.borderColor = '#1f0a5c';
  //     card.style.background = '';
  //     card.style.transform = '';
  //     card.style.cursor = 'grab';
  //     card.style.zIndex = '1';
  //     if (cover) cover.style.opacity = '1';
  //     if (info) info.style.display = 'flex';
  //     if (skeleton) skeleton.style.display = 'none';
  //   }
  // };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / 1048576).toFixed(1) + " MB";
  };

  return (
    <>
      <div
        style={{ width: '100%', height: isCompact ? 56 : 96 }}
        onMouseDown={(e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          onDragStart(file, e.clientX, e.clientY);

          const handleMouseUp = (ev: MouseEvent) => {
            onDragEnd(ev.clientX, ev.clientY);
            window.removeEventListener('mouseup', handleMouseUp);
          };
          window.addEventListener('mouseup', handleMouseUp);
        }}
      >
        <div
          ref={cardRef}
          className={`w-full h-full rounded-md border border-border bg-card shadow-md
            hover:shadow-lg hover:border-primary/60 transition-all duration-150
            ${file.deleted === 1 ? 'opacity-50 grayscale' : ''}
          `}
          style={{ cursor: 'grab' }}
        >
          <ContextMenu>
            <ContextMenuTrigger
              className={`flex cursor-grab h-full w-full items-center overflow-hidden
                ${isCompact ? 'px-2 py-1 gap-2' : 'p-3 gap-0'}
                ${isSelected ? 'border border-primary rounded-md' : ''}
              `}
              onClick={onSelect}
              onDoubleClick={onDoubleClick}
            >
              {/* Cover */}
              <div
                ref={coverRef}
                className="shrink-0 rounded-sm overflow-hidden transition-opacity"
                style={{
                  width: isCompact ? '28px' : '48px',
                  height: isCompact ? '40px' : '64px',
                  marginRight: isCompact ? '0' : '16px',
                  background: 'var(--background)',
                  border: '1px solid var(--border)',
                }}
              >
                <PdfCover filePath={file.path} thumbnailPath={file.thumbnailPath} id={file.id} />
              </div>

              {/* File info */}
              <div ref={fileInfoRef} className="flex flex-col truncate flex-1 min-w-0">
                <span className={`font-semibold truncate leading-tight ${isCompact ? 'text-[11px]' : 'text-sm'}`}>
                  {file.name}
                </span>
                {!isCompact && (
                  <>
                    <div className="text-[10px] text-muted-foreground mt-0.5 flex gap-2">
                      <span>{formatSize(file.sizeBytes)}</span>
                      <span>{file.createdAt ? new Date(file.createdAt).toLocaleDateString() : 'Unknown date'}</span>
                    </div>
                    <span className="text-[10px] text-muted-foreground/70 truncate">{file.path}</span>
                    {file.tags && (
                      <div className="flex gap-1 mt-1 overflow-hidden">
                        {file.tags.split(',').map((t, i) => (
                          <span key={i} className="text-[8px] px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 truncate max-w-15">
                            {t.trim()}
                          </span>
                        ))}
                      </div>
                    )}
                  </>
                )}
                {isCompact && (
                  <div className="text-[9px] text-muted-foreground/80 truncate leading-tight flex justify-between mt-1">
                    <span>{formatSize(file.sizeBytes)}</span>
                    {file.tags && <span className="text-primary font-bold">{file.tags.split(',')[0]}</span>}
                  </div>
                )}
              </div>

              {/* Drag skeleton — hidden by default, shown via setDragging */}
              <div ref={skeletonRef} className="flex-col gap-1.5 flex-1 min-w-0 ml-2" style={{ display: 'none' }}>
                <div className="h-2 rounded-full bg-white/5 w-3/4" />
                <div className="h-1.5 rounded-full bg-white/5 w-1/2" />
              </div>
            </ContextMenuTrigger>

            <ContextMenuContent className="w-48 bg-card text-foreground border border-border backdrop-blur-xl">
              <ContextMenuGroup>
                <ContextMenuItem className="cursor-pointer focus:bg-white/10" onClick={async () => {
                  const newTag = window.prompt("Enter tags (comma separated):", file.tags || '');
                  if (newTag !== null) { await updateTags(file.id, newTag.trim()); onFileChanged(); }
                }}>Add / Edit Tags</ContextMenuItem>
                <ContextMenuItem className="cursor-pointer focus:bg-white/10" onClick={() => setShowProperties(true)}>Properties</ContextMenuItem>
              </ContextMenuGroup>
              <ContextMenuSeparator className="bg-border" />
              <ContextMenuGroup>
                {file.deleted === 0 ? (
                  <ContextMenuItem className="cursor-pointer text-red-400 focus:bg-red-500/20 focus:text-red-300" onClick={async () => { await softDeletePDF(file.id); onFileChanged(); }}>
                    Move to Trash
                  </ContextMenuItem>
                ) : (
                  <>
                    <ContextMenuItem className="cursor-pointer text-green-400 focus:bg-green-500/20 focus:text-green-300" onClick={async () => { await restorePDF(file.id); onFileChanged(); }}>
                      Restore File
                    </ContextMenuItem>
                    <ContextMenuItem className="cursor-pointer text-red-400 focus:bg-red-500/20 focus:text-red-300" onClick={async () => {
                      if (window.confirm("Permanently delete this file from the library?")) { await permanentlyDeletePDF(file.id); onFileChanged(); }
                    }}>
                      Permanently Delete
                    </ContextMenuItem>
                  </>
                )}
              </ContextMenuGroup>
            </ContextMenuContent>
          </ContextMenu>
        </div>
      </div>

      <Dialog open={showProperties} onOpenChange={setShowProperties}>
        <DialogContent className="bg-card border border-border text-foreground sm:max-w-md">
          <DialogHeader><DialogTitle>Properties</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2 text-sm">
            <div>
              <span className="text-muted-foreground block text-xs uppercase tracking-wider mb-1">Name</span>
              <div className="bg-background/50 p-2 rounded border border-border/40 break-all">{file.name}</div>
            </div>
            <div>
              <span className="text-muted-foreground block text-xs uppercase tracking-wider mb-1">Path</span>
              <div className="bg-background/50 p-2 rounded border border-border/40 break-all font-mono text-xs">{file.path}</div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-muted-foreground block text-xs uppercase tracking-wider mb-1">Size</span>
                <div className="bg-background/50 p-2 rounded border border-border/40">{formatSize(file.sizeBytes)}</div>
              </div>
              <div>
                <span className="text-muted-foreground block text-xs uppercase tracking-wider mb-1">Tags</span>
                <div className="bg-background/50 p-2 rounded border border-border/40">{file.tags || 'None'}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-muted-foreground block text-xs uppercase tracking-wider mb-1">Created At</span>
                <div className="bg-background/50 p-2 rounded border border-border/40">{file.createdAt ? new Date(file.createdAt).toLocaleString() : 'Unknown'}</div>
              </div>
              <div>
                <span className="text-muted-foreground block text-xs uppercase tracking-wider mb-1">Modified At</span>
                <div className="bg-background/50 p-2 rounded border border-border/40">{file.modifiedAt ? new Date(file.modifiedAt).toLocaleString() : 'Unknown'}</div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
});

export default ItemCard;