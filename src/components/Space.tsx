import PDFpage from "@/pages/PDFpage";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Rnd } from "react-rnd";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";

export const MAX_TILES  = 3;
export const MAX_FLOATS = 2;

export type SnapZone = "full" | "left" | "middle" | "right";

interface SpaceProps {
  spaceData: { id: string; name: string; openedFiles: FileEntry[]; tiles?: Tile[]; floats?: FloatingWindow[] };
  registerDrop: (spaceId: string, handler: (file: FileEntry, zone?: SnapZone) => void) => () => void;
  onFloatDragUpdate?: (dragging: boolean, x?: number, y?: number, onSnap?: (zone: SnapZone) => void) => void;
  isFloatSnapping?: boolean;
  onTileCountChange?: (spaceId: string, count: number) => void;
  onSpaceUpdate?: (id: string, tiles: Tile[], floats: FloatingWindow[]) => void;
}

export interface Tile {
  id: string;
  file: FileEntry;
  slot: number;
  maximized: boolean;
  scrollTop?: number;
}

export interface FloatingWindow {
  id: string;
  file: FileEntry;
  x: number; y: number; w: number; h: number;
  minimized: boolean;
  zIndex: number;
  scrollTop?: number;
}

let zCounter = 100;

const Space = ({ spaceData, registerDrop, onFloatDragUpdate, isFloatSnapping, onTileCountChange, onSpaceUpdate }: SpaceProps) => {
  const [tiles,  setTiles]  = useState<Tile[]>(spaceData.tiles || []);
  const [floats, setFloats] = useState<FloatingWindow[]>(spaceData.floats || []);
  // FIX 1: track dragging float id in ref only — no state — so Rnd doesn't re-render mid-drag
  const draggingFloatId = useRef<string | null>(null);

  useEffect(() => {
    onTileCountChange?.(spaceData.id, tiles.length);
  }, [tiles.length, spaceData.id, onTileCountChange]);

  useEffect(() => {
    onSpaceUpdate?.(spaceData.id, tiles, floats);
  }, [tiles, floats, spaceData.id]);

  // ── Drop handler ──────────────────────────────────────────
  useEffect(() => {
    const unregister = registerDrop(spaceData.id, (file: FileEntry, zone?: SnapZone) => {
      if (!zone) {
        setFloats(prev => {
          if (prev.length >= MAX_FLOATS) return prev;
          return [...prev, {
            id: `float-${file.id}-${Date.now()}`,
            file,
            x: 120 + prev.length * 28,
            y: 100 + prev.length * 28,
            w: 560, h: 420,
            minimized: false,
            zIndex: ++zCounter,
          }];
        });
        return;
      }

      setTiles(prev => {
        if (prev.length >= MAX_TILES) return prev;

        const count  = prev.length;
        const sorted = [...prev].sort((a, b) => a.slot - b.slot);

        if (count === 0) {
          return [{ id: `tile-${file.id}-${Date.now()}`, file, slot: 0, maximized: false }];
        }

        if (count === 1) {
          if (zone === "left") {
            return [
              { id: `tile-${file.id}-${Date.now()}`, file, slot: 0, maximized: false },
              { ...sorted[0], slot: 1 },
            ];
          } else {
            return [
              { ...sorted[0], slot: 0 },
              { id: `tile-${file.id}-${Date.now()}`, file, slot: 1, maximized: false },
            ];
          }
        }

        if (count === 2) {
          if (zone === "left") {
            return [
              { id: `tile-${file.id}-${Date.now()}`, file, slot: 0, maximized: false },
              { ...sorted[0], slot: 1 },
              { ...sorted[1], slot: 2 },
            ];
          } else if (zone === "middle") {
            return [
              { ...sorted[0], slot: 0 },
              { id: `tile-${file.id}-${Date.now()}`, file, slot: 1, maximized: false },
              { ...sorted[1], slot: 2 },
            ];
          } else {
            return [
              { ...sorted[0], slot: 0 },
              { ...sorted[1], slot: 1 },
              { id: `tile-${file.id}-${Date.now()}`, file, slot: 2, maximized: false },
            ];
          }
        }

        return prev;
      });
    });
    return unregister;
  }, [spaceData.id, registerDrop]);

  // ── Tile actions ──────────────────────────────────────────
  const removeTile = useCallback((id: string) => {
    setTiles(prev =>
      prev.filter(t => t.id !== id)
        .sort((a, b) => a.slot - b.slot)
        .map((t, i) => ({ ...t, slot: i }))
    );
  }, []);

  const swapTiles = useCallback((idA: string, idB: string) => {
    setTiles(prev => {
      const a = prev.find(t => t.id === idA);
      const b = prev.find(t => t.id === idB);
      if (!a || !b) return prev;
      return prev.map(t =>
        t.id === idA ? { ...t, slot: b.slot } :
        t.id === idB ? { ...t, slot: a.slot } : t
      );
    });
  }, []);

  const setMaximized = useCallback((id: string, val: boolean) => {
    setTiles(prev => prev.map(t => t.id === id ? { ...t, maximized: val } : t));
  }, []);

  const tileToFloat = useCallback((tile: Tile, dropX: number, dropY: number) => {
    setTiles(prev =>
      prev.filter(t => t.id !== tile.id)
        .sort((a, b) => a.slot - b.slot)
        .map((t, i) => ({ ...t, slot: i }))
    );
    setFloats(prev => {
      if (prev.length >= MAX_FLOATS) return prev;
      return [...prev, {
        id: `float-${tile.file.id}-${Date.now()}`,
        file: tile.file,
        x: dropX - 280,
        y: dropY - 15,
        w: 560, h: 420,
        minimized: false,
        zIndex: ++zCounter,
      }];
    });
  }, []);

  // ── Float actions ─────────────────────────────────────────
  const focusFloat    = useCallback((id: string) => setFloats(prev => prev.map(f => f.id === id ? { ...f, zIndex: ++zCounter } : f)), []);
  const minimizeFloat = useCallback((id: string) => setFloats(prev => prev.map(f => f.id === id ? { ...f, minimized: true } : f)), []);
  const restoreFloat  = useCallback((id: string) => setFloats(prev => prev.map(f => f.id === id ? { ...f, minimized: false, zIndex: ++zCounter } : f)), []);
  const closeFloat    = useCallback((id: string) => setFloats(prev => prev.filter(f => f.id !== id)), []);

  const snapFloatToTile = useCallback((id: string, zone?: SnapZone) => {
    console.log(zone);
    
    setFloats(prev => {
      const fw = prev.find(f => f.id === id);
      if (!fw) return prev;
      setTiles(tiles => {
        if (tiles.length >= MAX_TILES) return tiles;
        return [...tiles, { id: `tile-${fw.file.id}-${Date.now()}`, file: fw.file, slot: tiles.length, maximized: false }];
      });
      return prev.filter(f => f.id !== id);
    });
  }, []);

  const sortedTiles     = [...tiles].sort((a, b) => a.slot - b.slot);
  const maximizedTile   = tiles.find(t => t.maximized);
  const minimizedFloats = floats.filter(f => f.minimized);
  const activeFloats    = floats.filter(f => !f.minimized);
  const empty           = tiles.length === 0 && floats.length === 0;

  return (
    <div className="w-full h-full relative overflow-hidden select-none" style={{ background: "var(--background)" }}>

      {/* ── Tiled strip with resizable panels ──────────────────────────────────── */}
      {tiles.length > 0 && !maximizedTile && (
        <div className="absolute inset-0" style={{ padding: "3px" }}>
          <ResizablePanelGroup orientation="horizontal">
            {sortedTiles.map((tile, idx) => (
              <React.Fragment key={tile.id}>
                {idx > 0 && (
                  <ResizableHandle className="w-1.5 hover:bg-primary/50 relative group flex items-center justify-center bg-transparent border-none">
                    <div className="w-[1.5px] h-12 rounded bg-border group-hover:bg-primary transition-colors" />
                  </ResizableHandle>
                )}
                <ResizablePanel minSize={15}>
                  <div className="w-full h-full p-0.5">
                    <TileWindow
                      tile={tile}
                      onClose={() => removeTile(tile.id)}
                      onTileToFloat={tileToFloat}
                      onMaximize={() => setMaximized(tile.id, true)}
                      onScrollChange={(scrollTop) => setTiles(prev => prev.map(t => t.id === tile.id ? { ...t, scrollTop } : t))}
                      onSwapLeft={() => {
                        const idx = sortedTiles.findIndex(t => t.id === tile.id);
                        if (idx > 0) swapTiles(tile.id, sortedTiles[idx - 1].id);
                      }}
                      onSwapRight={() => {
                        const idx = sortedTiles.findIndex(t => t.id === tile.id);
                        if (idx < sortedTiles.length - 1) swapTiles(tile.id, sortedTiles[idx + 1].id);
                      }}
                      isFirst={tile.slot === 0}
                      isLast={tile.slot === tiles.length - 1}
                    />
                  </div>
                </ResizablePanel>
              </React.Fragment>
            ))}
          </ResizablePanelGroup>
        </div>
      )}

      {/* ── Maximized overlay ──────────────────────────── */}
      {maximizedTile && (
        <div className="absolute inset-0 z-100" style={{ background: "var(--background)" }}>
          <PDFpage
            path={maximizedTile.file.path}
            initialScroll={maximizedTile.scrollTop ?? 0}
            onScrollChange={(scrollTop) => setTiles(prev => prev.map(t => t.id === maximizedTile.id ? { ...t, scrollTop } : t))}
            onHeaderMouseDown={() => {}}
            rightControls={
              <button
                onClick={() => setMaximized(maximizedTile.id, false)}
                className="w-4 h-4 rounded flex items-center justify-center  transition-colors cursor-pointer"
                title="Restore split"
              >
                <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                  <rect x="1" y="1" width="6" height="6" rx="1" stroke="rgba(255,255,255,0.6)" strokeWidth="1.2" fill="none"/>
                  <path d="M3 1v2H1" stroke="rgba(255,255,255,0.6)" strokeWidth="1" strokeLinecap="round"/>
                </svg>
              </button>
            }
          />
        </div>
      )}

      {/* ── Empty state ──────────────────────────────────── */}
      {empty && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 pointer-events-none">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center"
            style={{ background: "var(--card)", border: "1px solid var(--border)" }}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <rect x="2" y="2" width="6" height="6" rx="1.5" fill="rgba(255,255,255,0.18)"/>
              <rect x="10" y="2" width="6" height="6" rx="1.5" fill="rgba(255,255,255,0.09)"/>
              <rect x="2" y="10" width="6" height="6" rx="1.5" fill="rgba(255,255,255,0.09)"/>
              <rect x="10" y="10" width="6" height="6" rx="1.5" fill="rgba(255,255,255,0.05)"/>
            </svg>
          </div>
          <span className="text-neutral-600 text-xs tracking-widest uppercase font-semibold">{spaceData.name}</span>
          <span className="text-neutral-700 text-[11px]">Drag a PDF here</span>
        </div>
      )}

      {/* ── Floating windows ─────────────────────────────── */}
      {activeFloats.map(fw => (
        <FloatWindow
          key={fw.id}
          fw={fw}
          isSnapping={!!isFloatSnapping && draggingFloatId.current === fw.id}
          onFocus={() => focusFloat(fw.id)}
          onMinimize={() => minimizeFloat(fw.id)}
          onClose={() => closeFloat(fw.id)}
          onSnapToTile={(zone) => snapFloatToTile(fw.id, zone)}
          onDragStop={() => setTimeout(() => { onFloatDragUpdate?.(false); }, 0)}
          onDragStart={() => {
            draggingFloatId.current = fw.id;
            setTimeout(() => {
              onFloatDragUpdate?.(true, undefined, undefined, (zone) => snapFloatToTile(fw.id, zone));
            }, 0);
          }}
          onMove={() => {}}
          onResize={(w, h, x, y) => setFloats(prev => prev.map(f => f.id === fw.id ? { ...f, w, h, x, y } : f))}
          onPositionChange={(newX, newY) => setFloats(prev => prev.map(f => f.id === fw.id ? { ...f, x: newX, y: newY } : f))}
          onScrollChange={(scrollTop) => setFloats(prev => prev.map(f => f.id === fw.id ? { ...f, scrollTop } : f))}
        />
      ))}

      {/* ── Dock ─────────────────────────────────────────── */}
      {(minimizedFloats.length > 0 || maximizedTile) && (
        <div
          className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2 px-3 py-2 rounded-2xl z-150"
          style={{
            background: "rgba(18,18,24,0.88)",
            backdropFilter: "blur(16px)",
            border: "1px solid rgba(255,255,255,0.07)",
            boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
          }}
        >
          {maximizedTile && (
            <button
              onClick={() => setMaximized(maximizedTile.id, false)}
              title={`Restore ${maximizedTile.file.name} to split`}
              className="group flex flex-col items-center gap-1 cursor-pointer"
            >
              <div
                className="w-11 h-8 rounded-lg overflow-hidden flex items-center justify-center transition-transform duration-200 group-hover:scale-110 group-hover:-translate-y-1"
                style={{ background: "rgba(99,102,241,0.2)", border: "1px solid rgba(99,102,241,0.4)" }}
              >
                <div className="flex gap-0.5 w-7 h-5">
                  {Array.from({ length: tiles.length }).map((_, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-sm"
                      style={{ background: maximizedTile.slot === i ? "rgba(99,102,241,0.7)" : "rgba(255,255,255,0.15)" }}
                    />
                  ))}
                </div>
              </div>
              <span className="text-[9px] text-indigo-400 truncate w-11 text-center">Split</span>
            </button>
          )}
          {minimizedFloats.map(fw => (
            <button
              key={fw.id}
              onClick={() => restoreFloat(fw.id)}
              title={fw.file.name}
              className="group flex flex-col items-center gap-1 cursor-pointer"
            >
              <div
                className="w-11 h-8 rounded-lg overflow-hidden flex items-center justify-center transition-transform duration-200 group-hover:scale-110 group-hover:-translate-y-1"
                style={{ background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.25)" }}
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                  <rect x="2" y="1" width="12" height="14" rx="1.5" fill="rgba(148,163,184,0.25)" stroke="rgba(148,163,184,0.4)" strokeWidth="1"/>
                  <rect x="4" y="4" width="8" height="1.2" rx="0.6" fill="rgba(148,163,184,0.4)"/>
                  <rect x="4" y="7" width="5" height="1.2" rx="0.6" fill="rgba(148,163,184,0.3)"/>
                </svg>
              </div>
              <span className="text-[9px] text-neutral-500 truncate w-11 text-center">{fw.file.name.split(".")[0]}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── TileWindow ───────────────────────────────────────────────
const TileWindow = ({
  tile, onClose, onTileToFloat, onMaximize, onSwapLeft, onSwapRight, isFirst, isLast, onScrollChange,
}: {
  tile: Tile;
  onClose: () => void;
  onTileToFloat: (tile: Tile, dropX: number, dropY: number) => void;
  onMaximize: () => void;
  onSwapLeft: () => void;
  onSwapRight: () => void;
  isFirst: boolean;
  isLast: boolean;
  onScrollChange?: (scrollTop: number) => void;
}) => {
  const ghostRef   = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  const handleHeaderMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const startX = e.clientX, startY = e.clientY;

    const onMouseMove = (me: MouseEvent) => {
      const dx = me.clientX - startX, dy = me.clientY - startY;
      if (!isDragging.current && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
        isDragging.current = true;
        const ghost = ghostRef.current;
        if (ghost) { ghost.style.display = "block"; ghost.style.left = `${me.clientX}px`; ghost.style.top = `${me.clientY}px`; }
      }
      if (isDragging.current) {
        const ghost = ghostRef.current;
        if (ghost) { ghost.style.left = `${me.clientX}px`; ghost.style.top = `${me.clientY}px`; }
      }
    };

    const onMouseUp = (me: MouseEvent) => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      if (isDragging.current) {
        isDragging.current = false;
        const ghost = ghostRef.current;
        if (ghost) ghost.style.display = "none";
        onTileToFloat(tile, me.clientX, me.clientY);
      }
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  return (
    <>
      <div
        ref={ghostRef}
        className="fixed pointer-events-none z-[450] select-none"
        style={{ display: "none", transform: "translate(-50%, -50%) rotate(2deg) scale(0.92)", willChange: "left, top" }}
      >
        <div
          className="rounded-xl overflow-hidden shadow-2xl flex items-center justify-center"
          style={{ width: "180px", height: "120px", border: "1.5px solid var(--primary)", background: "var(--card)", backdropFilter: "blur(8px)" }}
        >
          <span className="text-[10px] text-muted-foreground truncate px-2">{tile.file.name}</span>
        </div>
      </div>

      <div
        className="relative overflow-hidden rounded-lg w-full h-full"
        style={{ border: "1px solid var(--border)", background: "var(--card)" }}
      >
        <PDFpage
          path={tile.file.path}
          initialScroll={tile.scrollTop ?? 0}
          onScrollChange={onScrollChange}
          onHeaderMouseDown={handleHeaderMouseDown}
          rightControls={
  <div className="flex items-center gap-1.5 text-neutral-500 dark:text-muted-foreground">
    {/* Swap Left Button */}
    {!isFirst && (
      <button 
        onClick={onSwapLeft} 
        className="w-5 h-5 rounded flex items-center justify-center text-neutral-600 dark:text-muted-foreground hover:text-neutral-900 dark:hover:text-foreground hover:bg-neutral-200/60 dark:hover:bg-muted-foreground/10 transition-colors cursor-pointer" 
        title="Move left"
      >
        <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
          <path d="M5 1L2 4L5 7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
    )}

    {/* Swap Right Button */}
    {!isLast && (
      <button 
        onClick={onSwapRight} 
        className="w-5 h-5 rounded flex items-center justify-center text-neutral-600 dark:text-muted-foreground hover:text-neutral-900 dark:hover:text-foreground hover:bg-neutral-200/60 dark:hover:bg-muted-foreground/10 transition-colors cursor-pointer" 
        title="Move right"
      >
        <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
          <path d="M3 1L6 4L3 7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
    )}

    {/* Maximize Button */}
    <button 
      onClick={onMaximize} 
      className="w-5 h-5 rounded flex items-center justify-center text-neutral-600 dark:text-muted-foreground hover:text-neutral-900 dark:hover:text-foreground hover:bg-neutral-200/60 dark:hover:bg-muted-foreground/10 transition-colors cursor-pointer" 
      title="Maximize"
    >
      <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
        <path d="M1 3V1h2M5 1h2v2M7 5v2H5M3 7H1V5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
      </svg>
    </button>

    {/* Float Button */}
    <button 
      onClick={() => onTileToFloat(tile, window.innerWidth / 2, window.innerHeight / 2)} 
      className="w-5 h-5 rounded flex items-center justify-center text-neutral-600 dark:text-muted-foreground hover:text-neutral-900 dark:hover:text-foreground hover:bg-neutral-200/60 dark:hover:bg-muted-foreground/10 transition-colors cursor-pointer" 
      title="Float"
    >
      <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
        <path d="M1 7L7 1M4 1h3v3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
      </svg>
    </button>

    {/* Close Button */}
    <button 
      onClick={onClose} 
      className="w-5 h-5 rounded flex items-center justify-center text-neutral-600 dark:text-muted-foreground hover:text-white dark:hover:text-white hover:bg-red-500/90 dark:hover:bg-red-500/80 transition-colors cursor-pointer" 
      title="Close"
    >
      <svg width="6" height="6" viewBox="0 0 6 6" fill="none">
        <path d="M1 1l4 4M5 1L1 5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
      </svg>
    </button>
  </div>
}
        />
      </div>
    </>
  );
};

// ─── FloatWindow ──────────────────────────────────────────────
const FloatWindow = ({ fw, isSnapping, onFocus, onMinimize, onClose, onSnapToTile, onDragStart, onMove, onResize, onDragStop, onPositionChange, onScrollChange }: {
  fw: FloatingWindow; isSnapping: boolean;
  onFocus: () => void; onMinimize: () => void; onClose: () => void; onSnapToTile: (zone?: SnapZone) => void;
  onDragStart: () => void; onMove: (x: number, y: number) => void; onResize: (w: number, h: number, x: number, y: number) => void;
  onDragStop: () => void; onPositionChange: (x: number, y: number) => void;
  onScrollChange?: (scrollTop: number) => void;
}) => {
  const ghostRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  const handleHeaderMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const startX = e.clientX, startY = e.clientY;
    const initialX = fw.x, initialY = fw.y;
    
    setTimeout(onFocus, 0);

    const onMouseMove = (me: MouseEvent) => {
      const dx = me.clientX - startX, dy = me.clientY - startY;
      if (!isDragging.current && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
        isDragging.current = true;
        const ghost = ghostRef.current;
        if (ghost) {
          ghost.style.display = "block";
          ghost.style.left = `${me.clientX}px`;
          ghost.style.top = `${me.clientY}px`;
        }
        onDragStart();
      }
      
      if (isDragging.current) {
        const ghost = ghostRef.current;
        if (ghost) {
          ghost.style.left = `${me.clientX}px`;
          ghost.style.top = `${me.clientY}px`;
        }
        onMove?.(me.clientX, me.clientY);
      }
    };

    const onMouseUp = (me: MouseEvent) => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      
      if (isDragging.current) {
        isDragging.current = false;
        const ghost = ghostRef.current;
        if (ghost) {
          ghost.style.display = "none";
        }
        
        const dx = me.clientX - startX, dy = me.clientY - startY;
        const newX = initialX + dx;
        const newY = initialY + dy;
        
        onPositionChange(newX, newY);
        onDragStop();
      }
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  return (
    <>
      {/* Ghost Card for Floating Window */}
      <div
        ref={ghostRef}
        className="fixed pointer-events-none select-none"
        style={{ display: "none", zIndex: 99999, transform: "translate(-50%, -15px)", willChange: "left, top" }}
      >
        <div
          className="rounded-lg overflow-hidden shadow-2xl flex flex-col"
          style={{ width: "300px", height: "200px", border: "1px solid var(--primary)", background: "var(--card)", backdropFilter: "blur(8px)" }}
        >
          <div className="flex items-center px-3 py-2 bg-card border-b border-border text-xs font-bold text-foreground truncate">
            {fw.file.name.split(/[\\/]/).pop()}
          </div>
          <div className="flex-1 flex items-center justify-center text-muted-foreground text-xs bg-background">
            Moving window...
          </div>
        </div>
      </div>

      <Rnd
        position={{ x: fw.x, y: fw.y }}
        size={{ width: fw.w, height: fw.h }}
        minWidth={300} minHeight={220}
        disableDragging={true}
        onMouseDown={() => setTimeout(onFocus, 0)}
        onResizeStop={(_, __, ref, ___, pos) => onResize(parseInt(ref.style.width), parseInt(ref.style.height), pos.x, pos.y)}
        enableUserSelectHack
        style={{
          zIndex: fw.zIndex,
          border: "1px solid var(--border)",
          borderRadius: "var(--radius)",
          overflow: "hidden",
          boxShadow: "0 24px 64px rgba(0,0,0,0.7)",
          background: "var(--card)",
          display: "flex",
          flexDirection: "column",
          transform: isSnapping ? "scale(0.85)" : "scale(1)",
          transition: "transform 0.15s cubic-bezier(0.4,0,0.2,1)",
          transformOrigin: "top center",
        }}
      >
        <div className="flex-1 overflow-hidden min-h-0 flex flex-col">
          <PDFpage
            path={fw.file.path}
            initialScroll={fw.scrollTop ?? 0}
            onScrollChange={onScrollChange}
            onHeaderMouseDown={handleHeaderMouseDown}
            dragHandleClassName="float-drag-handle"
       rightControls={
  <div className="flex items-center gap-1.5 text-muted-foreground">
    {/* Minimize Button */}
    <button 
      onClick={onMinimize} 
      className="w-5 h-5 rounded flex items-center justify-center hover:text-foreground hover:bg-muted-foreground/10 transition-colors cursor-pointer" 
      title="Minimize"
    >
      <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
        <path d="M1 4h6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
      </svg>
    </button>

    {/* Snap to Tile Button */}
    <button 
      onClick={() => onSnapToTile()} 
      className="w-5 h-5 rounded flex items-center justify-center hover:text-foreground hover:bg-muted-foreground/10 transition-colors cursor-pointer" 
      title="Snap to tile"
    >
      <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
        <rect x="1" y="1" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.2" fill="none"/>
      </svg>
    </button>

    {/* Close Button - Changes to a soft red highlight on hover */}
    <button 
      onClick={onClose} 
      className="w-5 h-5 rounded flex items-center justify-center hover:text-white hover:bg-red-500/80 transition-colors cursor-pointer" 
      title="Close"
    >
      <svg width="6" height="6" viewBox="0 0 6 6" fill="none">
        <path d="M1 1l4 4M5 1L1 5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
      </svg>
    </button>
  </div>
}
          />
        </div>
      </Rnd>
    </>
  );
};

export default Space;