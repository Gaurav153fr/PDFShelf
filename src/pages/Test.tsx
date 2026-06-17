// Test.tsx
import Space from "@/components/Space";
import { MAX_TILES } from "@/components/Space";
import type { SnapZone } from "@/components/Space";
import Tab from "@/components/Tab";
import { triggerAsyncScan } from "@/db/database";
import { Plus, Trash2 } from "lucide-react";
import type { Tile, FloatingWindow } from "@/components/Space";
import { useCallback, useEffect, useRef, useState } from "react";
import PdfCover from "@/components/PDFCover";
import { toJpeg } from "html-to-image";
import { Link } from "react-router-dom";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const SpaceItem = ({ 
  space, 
  currentSpace, 
  handleSpaceChange, 
  spacesLength, 
  handleDelete, 
  handleRename 
}: any) => {
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(space.name);

  return (
    <div className="group relative flex">
      <Popover open={isRenaming} onOpenChange={setIsRenaming}>
        <PopoverTrigger asChild>
          <button
            className={`flex-1 px-3 py-2 rounded-lg cursor-pointer transition-all text-xs font-semibold select-none text-left pr-8
              ${space.id === currentSpace
                ? "bg-primary text-primary-foreground shadow-[0_2px_12px_var(--theme-accent-glow)]"
                : "bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-foreground border border-white/5"
              }`}
            onClick={() => handleSpaceChange(space.id)}
            onDoubleClick={() => { setIsRenaming(true); setRenameValue(space.name); }}
          >
            {space.name}
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-56 p-3 flex gap-2" side="right" align="start">
          <input 
            value={renameValue} 
            onChange={e => setRenameValue(e.target.value)} 
            onKeyDown={e => {
              if (e.key === 'Enter') {
                handleRename(space.id, renameValue);
                setIsRenaming(false);
              }
            }}
            className="flex-1 bg-background border border-border rounded px-2 py-1 text-sm focus:outline-none focus:border-primary"
            autoFocus
          />
          <button 
            onClick={() => {
              handleRename(space.id, renameValue);
              setIsRenaming(false);
            }}
            className="bg-primary text-primary-foreground px-3 py-1 rounded text-sm font-medium hover:bg-primary/90 cursor-pointer"
          >
            Save
          </button>
        </PopoverContent>
      </Popover>
      {spacesLength > 1 && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleDelete(space);
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded flex items-center justify-center text-neutral-500 hover:bg-red-500/80 hover:text-white opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
          title="Delete space"
        >
          <Trash2 size={12} />
        </button>
      )}
    </div>
  );
};

interface SpaceData {
  id: string;
  name: string;
  openedFiles: FileEntry[];
  tiles?: Tile[];
  floats?: FloatingWindow[];
}

const INITIAL_SPACES: SpaceData[] = [
  { id: "space-1", name: "Space 1", openedFiles: [] },
  { id: "space-2", name: "Space 2", openedFiles: [] },
  { id: "space-3", name: "Space 3", openedFiles: [] },
];

// ── Snap options per tile count ────────────────────────────────
// FIX 3: at 3 tiles show a "Space Full" option in the bar instead of
//         hiding the bar and showing the red overlay immediately.
const getSnapOptions = (
  tileCount: number
): { zone: SnapZone; label: string; icon: React.ReactNode; disabled?: boolean }[] => {
  if (tileCount === 0) {
    return [
      {
        zone: "full",
        label: "Open",
       icon: <div className="w-10 h-8 rounded border border-border bg-primary/10" />,
      },
    ];
  }

  if (tileCount === 1) {
    return [
      {
        zone: "left",
        label: "Left",
        icon: (
          <div className="w-10 h-8 flex gap-0.5">
            <div className="flex-1 rounded-l border border-border bg-primary/10" />
            <div className="flex-1 rounded-r border border-white/10 bg-white/5" />
          </div>
        ),
      },
      {
        zone: "right",
        label: "Right",
        icon: (
          <div className="w-10 h-8 flex gap-0.5">
            <div className="flex-1 rounded-l border border-white/10 bg-white/5" />
            <div className="flex-1 rounded-r border border-border bg-primary/10" />
          </div>
        ),
      },
    ];
  }

 if (tileCount === 2) {
  return [
    {
      zone: "left",
      label: "Left",
      icon: (
        <div className="w-10 h-8 flex gap-0.5">
          {/* Active Highlighted Zone */}
          <div className="flex-[1.2] rounded-l border border-border bg-primary/25" />
          {/* Faint Background Zones */}
          <div className="flex-1 border border-neutral-200 dark:border-white/5 bg-neutral-100/50 dark:bg-white/5" />
          <div className="flex-1 rounded-r border border-neutral-200 dark:border-white/5 bg-neutral-100/50 dark:bg-white/5" />
        </div>
      ),
    },
    {
      zone: "middle",
      label: "Middle",
      icon: (
        <div className="w-10 h-8 flex gap-0.5">
          <div className="flex-1 rounded-l border border-neutral-200 dark:border-white/5 bg-neutral-100/50 dark:bg-white/5" />
          {/* Active Highlighted Zone */}
          <div className="flex-[1.2] border border-border bg-primary/25" />
          <div className="flex-1 rounded-r border border-neutral-200 dark:border-white/5 bg-neutral-100/50 dark:bg-white/5" />
        </div>
      ),
    },
    {
      zone: "right",
      label: "Right",
      icon: (
        <div className="w-10 h-8 flex gap-0.5">
          <div className="flex-1 rounded-l border border-neutral-200 dark:border-white/5 bg-neutral-100/50 dark:bg-white/5" />
          <div className="flex-1 border border-neutral-200 dark:border-white/5 bg-neutral-100/50 dark:bg-white/5" />
          {/* Active Highlighted Zone */}
          <div className="flex-[1.2] rounded-r border border-border bg-primary/25" />
        </div>
      ),
    },
  ];
}

  // FIX 3: 3 tiles — show a disabled "full" indicator in the snap bar
  // instead of the red overlay. The bar stays visible so the user sees
  // feedback, but nothing is selectable.
  return [
    {
      zone: "full",
      label: "Full",
      disabled: true,
      icon: (
        <div className="w-10 h-8 flex gap-0.5">
          <div className="flex-1 rounded-l border border-red-500/40 bg-red-500/10" />
          <div className="flex-1 border border-red-500/40 bg-red-500/10" />
          <div className="flex-1 rounded-r border border-red-500/40 bg-red-500/10" />
        </div>
      ),
    },
  ];
};

// ── Mission Control ────────────────────────────────────────────
const MacMissionControl = ({
  spaces, currentSpace, onSelectSpace, onClose, spacesSummary, spacePreviews,
}: {
  spaces: SpaceData[];
  currentSpace: string;
  onSelectSpace: (id: string) => void;
  onClose: () => void;
  spacesSummary: Record<string, { tileCount: number; floatCount: number }>;
  spacePreviews: Record<string, string>;
}) => (
  <div
    className="fixed inset-0 z-[500] flex flex-col items-center justify-center"
    style={{ background: "rgba(4,4,8,0.94)", backdropFilter: "blur(28px)" }}
    onClick={onClose}
  >
    <span className="text-[10px] tracking-[0.35em] uppercase text-neutral-500 font-semibold mb-12">
      Mission Control — Switch Space
    </span>

    <div className="flex gap-8 items-end pb-8" onClick={e => e.stopPropagation()} style={{ perspective: "1400px" }}>
      {spaces.map((space, idx) => {
        const isActive    = space.id === currentSpace;
        const summary     = spacesSummary[space.id] ?? { tileCount: 0, floatCount: 0 };
        const total       = summary.tileCount + summary.floatCount;
        const rotateY     = idx === 0 ? 16 : idx === spaces.length - 1 ? -16 : 0;
        const scale       = isActive ? 1 : 0.88;
        const livePreview = spacePreviews[space.id];

        return (
          <button
            key={space.id}
            onClick={() => { onSelectSpace(space.id); onClose(); }}
            className="flex flex-col items-center gap-4 group cursor-pointer"
            style={{
              transform: `rotateY(${rotateY}deg) scale(${scale})`,
              transition: "transform 0.35s cubic-bezier(0.25, 1, 0.5, 1)",
              transformStyle: "preserve-3d",
            }}
          >
            <div
              className="relative overflow-hidden rounded-xl transition-all duration-300 group-hover:scale-105"
              style={{
                width: "280px", height: "175px",
                background: "#0a0a0f",
                border: isActive ? "2px solid rgba(99,102,241,0.85)" : "1px solid rgba(255,255,255,0.08)",
                boxShadow: isActive
                  ? "0 0 40px rgba(99,102,241,0.3), 0 24px 50px rgba(0,0,0,0.85)"
                  : "0 16px 40px rgba(0,0,0,0.65)",
              }}
            >
              {livePreview ? (
                <div className="w-full h-full bg-cover bg-center bg-no-repeat" style={{ backgroundImage: `url(${livePreview})` }} />
              ) : total > 0 ? (
                <div className="absolute inset-2 grid grid-cols-2 grid-rows-2 gap-[3px]">
                  {Array.from({ length: Math.min(total, 4) }).map((_, i) => (
                    <div key={i} className="rounded" style={{ background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.15)" }} />
                  ))}
                </div>
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-neutral-700 text-[10px] tracking-widest uppercase font-medium">Empty Space</span>
                </div>
              )}
              {isActive && (
                <div className="absolute top-3 right-3 w-2.5 h-2.5 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,1)]" />
              )}
            </div>

            <div className="flex flex-col items-center gap-0.5">
              <span className={`text-xs font-semibold tracking-wide transition-colors ${isActive ? "text-indigo-400" : "text-neutral-400 group-hover:text-neutral-200"}`}>
                {space.name}
              </span>
              {total > 0 && (
                <span className="text-[10px] text-neutral-600">{total} window{total > 1 ? "s" : ""}</span>
              )}
            </div>
          </button>
        );
      })}
    </div>

    <button onClick={onClose} className="mt-6 text-[10px] text-neutral-600 hover:text-neutral-400 tracking-[0.2em] uppercase transition-colors cursor-pointer">
      Close · Esc
    </button>
  </div>
);

// ── Snap layout bar ────────────────────────────────────────────
const SnapLayoutBar = ({
  visible, hoveredZone, onPickZone, options, mode = "float"
}: {
  visible: boolean;
  hoveredZone: SnapZone | null;
  onPickZone: (zone: SnapZone) => void;
  options: { zone: SnapZone; label: string; icon: React.ReactNode; disabled?: boolean }[];
  mode?: "list" | "float";
}) => {
  const isListMode = mode === "list";
  return (
    <div
      className={`fixed z-400 flex flex-col items-center ${isListMode ? "inset-0 justify-center" : "top-0 left-1/2"}`}
      style={{
        pointerEvents: visible ? "all" : "none",
        opacity: visible ? 1 : 0,
        background: isListMode ? "rgba(0,0,0,0.5)" : "transparent",
        backdropFilter: isListMode ? "blur(12px)" : "none",
        transform: isListMode ? "none" : `translateX(-50%) translateY(${visible ? "0" : "-100%"})`,
        transition: "opacity 0.2s ease, transform 0.22s cubic-bezier(0.4,0,0.2,1)",
      }}
    >
      <div 
        className="flex flex-col items-center transition-transform duration-300" 
        style={{ transform: isListMode ? "scale(1.5)" : "scale(1)" }}
      >
        <div className={`text-indigo-400/70 tracking-widest uppercase font-semibold ${isListMode ? "text-[12px] mb-3 drop-shadow-md" : "text-[10px] mb-1.5 mt-2"}`}>
          {isListMode ? "Drop to Snap" : "Snap layout"}
        </div>
        <div
          className="flex items-center gap-2 px-4 py-3 rounded-2xl"
          style={{
            background: "rgba(12,12,18,0.96)",
            border: "1px solid rgba(99,102,241,0.25)",
            backdropFilter: "blur(24px)",
            boxShadow: "0 16px 48px rgba(0,0,0,0.7), 0 0 0 1px rgba(99,102,241,0.1)",
          }}
        >
      {options.map(opt => (
        <button
          key={opt.zone}
          data-zone={opt.zone}
          disabled={opt.disabled}
          // FIX 2: use onMouseDown instead of onMouseUp so the click fires
          // before Rnd's onDragStop clears isFloatDragging state
        onMouseUp={opt.disabled ? undefined : () => onPickZone(opt.zone)}
          className="flex flex-col items-center gap-1.5 p-2 rounded-xl transition-all duration-150"
          style={{
            cursor: opt.disabled ? "not-allowed" : "crosshair",
            opacity: opt.disabled ? 0.45 : 1,
            background: !opt.disabled && hoveredZone === opt.zone ? "rgba(99,102,241,0.2)" : "transparent",
            border: !opt.disabled && hoveredZone === opt.zone ? "1px solid rgba(99,102,241,0.5)" : "1px solid transparent",
            transform: !opt.disabled && hoveredZone === opt.zone ? "scale(1.12)" : "scale(1)",
          }}
          title={opt.disabled ? `Space full (max ${MAX_TILES} tiles)` : opt.label}
        >
          {opt.icon}
          <span
            className="text-[9px] tracking-wide uppercase font-medium transition-colors"
            style={{
              color: opt.disabled
                ? "rgba(239,68,68,0.6)"
                : hoveredZone === opt.zone
                  ? "rgba(165,180,252,1)"
                  : "rgba(115,115,135,1)",
            }}
          >
            {opt.disabled ? `Max ${MAX_TILES}` : opt.label}
          </span>
        </button>
      ))}
    </div>
      </div>
      {!isListMode && (
        <div className="w-3 h-1.5 mt-0" style={{ background: "rgba(99,102,241,0.25)", clipPath: "polygon(0 0, 100% 0, 50% 100%)" }} />
      )}
    </div>
  );
};

// ── Drag ghost ─────────────────────────────────────────────────
const DragGhost = ({ file, x, y, visible }: { file: FileEntry | null; x: number; y: number; visible: boolean }) => {
  if (!visible || !file) return null;
  return (
    <div
      className="fixed pointer-events-none z-450 select-none"
      style={{
        left: x, top: y,
        transform: "translate(-50%, -50%) rotate(3deg) scale(0.95)",
        transition: "transform 0.05s ease",
        willChange: "transform, left, top",
      }}
    >
      <div
        className="rounded-xl overflow-hidden shadow-2xl"
        style={{
          width: "72px", height: "96px",
          border: "1.5px solid rgba(99,102,241,0.45)",
          background: "rgba(14,14,20,0.92)",
          backdropFilter: "blur(8px)",
          boxShadow: "0 16px 40px rgba(0,0,0,0.7), 0 0 0 1px rgba(99,102,241,0.15)",
        }}
      >
        <PdfCover filePath={file.path} thumbnailPath={file.thumbnailPath} id={file.id} />
      </div>
      <div className="absolute inset-0 rounded-xl" style={{ boxShadow: "0 0 24px rgba(99,102,241,0.35)", pointerEvents: "none" }} />
    </div>
  );
};

// ── Main Test page ─────────────────────────────────────────────
const Test = () => {
  const [spaces, setSpaces] = useState<SpaceData[]>(() => {
    try {
      const saved = localStorage.getItem("pdf-shelf-spaces");
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error("Failed to load spaces from localStorage", e);
    }
    return INITIAL_SPACES;
  });
  
  const [currentSpace, setCurrentSpace] = useState(() => {
    try {
      const saved = localStorage.getItem("pdf-shelf-current-space");
      if (saved) return saved;
    } catch {}
    return "space-1";
  });
  const [showMissionControl, setShowMissionControl] = useState(false);
  const [isDragging, setIsDragging]                 = useState(false);
  const [dragFile, setDragFile]                     = useState<FileEntry | null>(null);
  const [ghostPos, setGhostPos]                     = useState({ x: 0, y: 0 });
  const [hoveredZone, setHoveredZone]               = useState<SnapZone | null>(null);
  const [showSpacesTutorial, setShowSpacesTutorial] = useState(() => {
    return localStorage.getItem('pdf-shelf-first-time-spaces') !== 'true';
  });
  const [isFloatDragging, setIsFloatDragging]       = useState(false);
  const [spacePreviews, setSpacePreviews]           = useState<Record<string, string>>({});
  const [spaceTileCounts, setSpaceTileCounts]       = useState<Record<string, number>>({});
  const [transitionOverlay, setTransitionOverlay]   = useState<string | null>(null);
  const [lowMemory]                                 = useState(() => {
    return localStorage.getItem('pdf-shelf-low-memory') !== 'false';
  });

  const hoveredZoneRef       = useRef<SnapZone | null>(null);
  const isDraggingRef        = useRef(false);
  const floatDragCallbackRef = useRef<((zone: SnapZone) => void) | null>(null);
  const spaceDropHandlers    = useRef<Map<string, (file: FileEntry, zone?: SnapZone) => void>>(new Map());

  const registerSpaceDrop = useCallback(
    (spaceId: string, handler: (file: FileEntry, zone?: SnapZone) => void) => {
      spaceDropHandlers.current.set(spaceId, handler);
      return () => spaceDropHandlers.current.delete(spaceId);
    }, []
  );

  const handleTileCountChange = useCallback((spaceId: string, count: number) => {
    setSpaceTileCounts(prev => ({ ...prev, [spaceId]: count }));
  }, []);

  const handleSpaceUpdate = useCallback((id: string, tiles: Tile[], floats: FloatingWindow[]) => {
    setSpaces(prev => prev.map(s => s.id === id ? { ...s, tiles, floats } : s));
  }, []);

  useEffect(() => {
    localStorage.setItem("pdf-shelf-spaces", JSON.stringify(spaces));
  }, [spaces]);

  useEffect(() => {
    localStorage.setItem("pdf-shelf-current-space", currentSpace);
  }, [currentSpace]);

  const spacesSummary: Record<string, { tileCount: number; floatCount: number }> = {};
  spaces.forEach(s => {
    spacesSummary[s.id] = { tileCount: spaceTileCounts[s.id] ?? 0, floatCount: s.openedFiles.length };
  });

  useEffect(() => { triggerAsyncScan().catch(console.error); }, []);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      setGhostPos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "m") { e.preventDefault(); setShowMissionControl(v => !v); }
      if (e.key === "Escape") setShowMissionControl(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const handleDoubleClick = useCallback(async (file: FileEntry) => {
    const ext = file.path.split('.').pop()?.toLowerCase() || '';
    if (ext !== 'pdf') {
      try {
        const { openUrl } = await import('@tauri-apps/plugin-opener');
        await openUrl(file.path);
      } catch (err) {
        console.error("Failed to open externally", err);
      }
      return;
    }

    const newId = `space-${Date.now()}`;
    setSpaces(prev => [...prev, { id: newId, name: `Space ${prev.length + 1}`, openedFiles: [file] }]);
    setCurrentSpace(newId);
    setTimeout(() => {
      const handler = spaceDropHandlers.current.get(newId);
      if (handler) {
        handler(file, "full");
        setSpaceTileCounts(prev => ({ ...prev, [newId]: 1 }));
      }
    }, 100);
  }, []);

  const handleDragStart = useCallback((file: FileEntry, x: number, y: number) => {
    isDraggingRef.current = true;
    setIsDragging(true);
    setDragFile(file);
    setGhostPos({ x, y });
    setHoveredZone(null);
  }, []);

  const handleDragEnd = useCallback((_x: number, _y: number) => {
    isDraggingRef.current = false;
    setIsDragging(false);
    const file = dragFile;
    if (file) {
      const handler    = spaceDropHandlers.current.get(currentSpace);
      const isFull     = (spaceTileCounts[currentSpace] || 0) >= MAX_TILES;
  if (handler && !(hoveredZone && isFull)) {
  // If no zone picked, default first drop to "full" so it tiles instead of floating
  const zone = hoveredZone ?? (currentTileCount === 0 ? "full" : undefined);
  handler(file, zone);
        if (hoveredZone) {
          setSpaceTileCounts(prev => ({ ...prev, [currentSpace]: (prev[currentSpace] || 0) + 1 }));
        }
      }
    }
  // Delay clearing so snap bar onMouseUp can still fire on the same event tick
setTimeout(() => {
  setHoveredZone(null);
  setDragFile(null);
}, 100);
  }, [dragFile, currentSpace, hoveredZone, spaceTileCounts]);

  // FIX 2: handlePickZone is now triggered by onMouseDown on the snap buttons,
  // which fires before Rnd's onDragStop. This means isFloatDragging is still
  // true when the pick fires, so the callback executes correctly.
  const handlePickZone = useCallback((zone: SnapZone) => {
    const isFull = (spaceTileCounts[currentSpace] || 0) >= MAX_TILES;
    if (isFull) return; // disabled option — do nothing

    if (isFloatDragging && floatDragCallbackRef.current) {
      floatDragCallbackRef.current(zone);
    } else if (dragFile) {
      const handler = spaceDropHandlers.current.get(currentSpace);
      if (handler) {
        handler(dragFile, zone);
        setSpaceTileCounts(prev => ({ ...prev, [currentSpace]: (prev[currentSpace] || 0) + 1 }));
      }
    }
    isDraggingRef.current = false;
    setIsDragging(false);
    setIsFloatDragging(false);
    floatDragCallbackRef.current = null;
    setDragFile(null);
    setHoveredZone(null);
    hoveredZoneRef.current = null;
  }, [dragFile, currentSpace, isFloatDragging, spaceTileCounts]);

  const handleFloatDragUpdate = useCallback((dragging: boolean, _x?: number, _y?: number, onSnap?: (zone: SnapZone) => void) => {
    setIsFloatDragging(dragging);
    if (dragging && onSnap) floatDragCallbackRef.current = onSnap;
    if (!dragging) {
      // FIX 2: this path is now only reached when Rnd fires onDragStop WITHOUT
      // a snap bar click (i.e. user dropped the float without snapping).
      // When a snap bar button is clicked (onMouseDown), handlePickZone runs
      // first and sets isFloatDragging=false, so this block is a no-op then.
      if (hoveredZoneRef.current && floatDragCallbackRef.current) {
        floatDragCallbackRef.current(hoveredZoneRef.current);
      }
      setHoveredZone(null);
      hoveredZoneRef.current = null;
      floatDragCallbackRef.current = null;
    }
  }, []);

  const handleMissionControl = useCallback(() => {
    const el = document.querySelector(`[data-space-viewport="${currentSpace}"]`);
    if (el) {
      setTimeout(async () => {
        try {
          const dataUrl = await toJpeg(el as HTMLElement, { quality: 0.3, pixelRatio: 0.4 });
          setSpacePreviews(prev => ({ ...prev, [currentSpace]: dataUrl }));
        } catch (_) {}
      }, 0);
    }
    setShowMissionControl(v => !v);
  }, [currentSpace]);

  const handleSpaceChange = useCallback((nextSpaceId: string) => {
    if (nextSpaceId === currentSpace) return;
    
    if (lowMemory) {
      // Take a screenshot of the current viewport for crossfade + mission control
      const el = document.querySelector(`[data-space-viewport="${currentSpace}"]`);
      if (el) {
        try {
          // Use a lightweight canvas clone for the crossfade overlay
          toJpeg(el as HTMLElement, { quality: 0.5, pixelRatio: 0.5 }).then(dataUrl => {
            setSpacePreviews(prev => ({ ...prev, [currentSpace]: dataUrl }));
          }).catch(() => {});
        } catch (_) {}
        // Show a snapshot overlay immediately (use the existing preview if available)
        const existing = spacePreviews[currentSpace];
        if (existing) {
          setTransitionOverlay(existing);
        }
      }
      setCurrentSpace(nextSpaceId);
      // Fade out the overlay after the new space has had time to render
      setTimeout(() => setTransitionOverlay(null), 350);
    } else {
      // High performance/memory mode: switch instantly without loading transition overlay
      setCurrentSpace(nextSpaceId);
    }
  }, [currentSpace, spacePreviews, lowMemory]);

  const currentTileCount = spaceTileCounts[currentSpace] ?? 0;
  // FIX 3: always pass options — even at max tiles we pass the disabled indicator
  const snapOptions = getSnapOptions(currentTileCount);

  return (
    <div
      className="w-screen h-screen flex relative overflow-hidden bg-background text-foreground transition-all duration-300"
      style={{ cursor: isDragging ? "grabbing" : "default" }}
    >
      <Dialog open={showSpacesTutorial} onOpenChange={(open) => {
          setShowSpacesTutorial(open);
          if (!open) localStorage.setItem('pdf-shelf-first-time-spaces', 'true');
      }}>
          <DialogContent className="sm:max-w-md bg-card border-border">
            <DialogHeader>
              <DialogTitle className="text-foreground">Welcome to Spaces! 🚀</DialogTitle>
              <DialogDescription className="pt-2 text-muted-foreground">
                Spaces are smart collections where you can open files in split-screen or floating windows. 
                Everything you arrange in a Space is automatically saved—even after you quit the app!
                <br /><br />
                Drag and drop files from the sidebar to the main area to add them to your current space.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button className="cursor-pointer" onClick={() => {
                  setShowSpacesTutorial(false);
                  localStorage.setItem('pdf-shelf-first-time-spaces', 'true');
              }}>Got it!</Button>
            </DialogFooter>
          </DialogContent>
      </Dialog>
      
      <DragGhost file={dragFile} x={ghostPos.x} y={ghostPos.y} visible={isDragging} />

      {/* FIX 3: snap bar always shows when dragging (no more immediate red overlay) */}
      <SnapLayoutBar
        visible={isDragging || isFloatDragging}
        hoveredZone={hoveredZone}
        onPickZone={handlePickZone}
        options={snapOptions}
        mode={isDragging ? "list" : "float"}
      />

      {showMissionControl && (
        <MacMissionControl
          spaces={spaces}
          currentSpace={currentSpace}
          onSelectSpace={setCurrentSpace}
          onClose={() => setShowMissionControl(false)}
          spacesSummary={spacesSummary}
          spacePreviews={spacePreviews}
        />
      )}

      <div className="flex w-full h-full overflow-hidden">
        <Tab
          handleDragStart={handleDragStart}
          handleDragEnd={handleDragEnd}
          handleDoubleClick={handleDoubleClick}
          isDragging={isDragging}
        />

        {/* Spaces sidebar */}
        <div
          className="flex flex-col gap-1.5 p-2 shrink-0 z-10"
          style={{ background: "var(--card)", borderRight: "1px solid var(--border)" }}
        >

              <Link 
  to="/" 
  className=" my-3 text-sm font-medium transition-colors hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
  style={{ 
    color: "var(--primary)",
    // Optional: sets the focus ring color to match your theme accent as well
    ["--tw-ring-color" as any]: "var(--primary)" 
  }}
>
  Back to Library
</Link>
          <div className="px-2 py-1 mb-1">
            <span className="text-[9px] text-muted-foreground tracking-widest uppercase font-semibold">Spaces</span>
          </div>

     
          {spaces.map(space => (
            <SpaceItem 
              key={space.id}
              space={space} 
              currentSpace={currentSpace} 
              handleSpaceChange={handleSpaceChange} 
              spacesLength={spaces.length} 
              handleDelete={(space: any) => {
                if (window.confirm(`Are you sure you want to delete ${space.name}?`)) {
                  setSpaces(prev => {
                    const next = prev.filter(s => s.id !== space.id);
                    if (currentSpace === space.id && next.length > 0) {
                      setCurrentSpace(next[0].id);
                    }
                    return next;
                  });
                }
              }} 
              handleRename={(id: string, name: string) => {
                setSpaces(prev => prev.map(s => s.id === id ? { ...s, name } : s));
              }}
            />
          ))}
          <button
            onClick={() => {
              const newId = `space-${Date.now()}`;
              setSpaces(prev => [...prev, { id: newId, name: `Space ${prev.length + 1}`, openedFiles: [] }]);
              handleSpaceChange(newId);
            }}
            className="flex items-center justify-center gap-1.5 px-3 py-2 mt-1 rounded-lg border border-dashed border-white/10 hover:border-white/20 hover:bg-white/5 transition-all text-neutral-400 hover:text-neutral-200 cursor-pointer text-[10px] uppercase tracking-wider font-bold"
          >
            <Plus size={12} strokeWidth={2.5} /> New
          </button>
          <div className="flex-1" />
          <button
            onClick={handleMissionControl}
            className="px-2 py-2 rounded-lg cursor-pointer transition-all text-neutral-600 hover:text-neutral-300 hover:bg-white/5 flex flex-col items-center gap-1"
          >
            <svg width="16" height="14" viewBox="0 0 16 14" fill="none">
              <rect x="0" y="0" width="7" height="6" rx="1.5" fill="currentColor" opacity=".5"/>
              <rect x="9" y="0" width="7" height="6" rx="1.5" fill="currentColor" opacity=".3"/>
              <rect x="0" y="8" width="7" height="6" rx="1.5" fill="currentColor" opacity=".3"/>
              <rect x="9" y="8" width="7" height="6" rx="1.5" fill="currentColor" opacity=".2"/>
            </svg>
            <span className="text-[8px] tracking-widest uppercase font-semibold">Spaces</span>
          </button>
        </div>

        {/* Space viewports — only the active space is mounted to save memory */}
        <div className="flex-1 h-full relative">
          {/* Crossfade overlay — shows a screenshot of the old space while the new one loads */}
          {transitionOverlay && (
            <div
              className="absolute inset-0 z-50 bg-cover bg-center bg-no-repeat pointer-events-none"
              style={{
                backgroundImage: `url(${transitionOverlay})`,
                animation: "fadeOut 350ms ease-out forwards",
              }}
            />
          )}
          {spaces.map(space => {
            const isCurrent = space.id === currentSpace;
            if (lowMemory) {
              return isCurrent ? (
                <div
                  key={space.id}
                  data-space-viewport={space.id}
                  className="absolute inset-0"
                >
                  <Space
                    spaceData={space}
                    registerDrop={registerSpaceDrop}
                    onFloatDragUpdate={handleFloatDragUpdate}
                    isFloatSnapping={isFloatDragging}
                    onTileCountChange={handleTileCountChange}
                    onSpaceUpdate={handleSpaceUpdate}
                  />
                </div>
              ) : null;
            } else {
              // High memory / performance mode: keep all spaces mounted but hidden
              return (
                <div
                  key={space.id}
                  data-space-viewport={space.id}
                  className="absolute inset-0"
                  style={{ display: isCurrent ? 'block' : 'none' }}
                >
                  <Space
                    spaceData={space}
                    registerDrop={registerSpaceDrop}
                    onFloatDragUpdate={handleFloatDragUpdate}
                    isFloatSnapping={isFloatDragging}
                    onTileCountChange={handleTileCountChange}
                    onSpaceUpdate={handleSpaceUpdate}
                  />
                </div>
              );
            }
          })}
          <style>{`
            @keyframes fadeOut {
              from { opacity: 1; }
              to { opacity: 0; }
            }
          `}</style>
        </div>
      </div>
    </div>
  );
};

export default Test;