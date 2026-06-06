// Tab.tsx — defaults to LEFT, always shows faint edge strip, passes new drag API
import React, { useCallback, useEffect, useRef, useState } from 'react'
import ItemContainer from './ItemContainer';

const SNAP_THRESHOLD = 40;
const DEFAULT_WIDTH = 280;
const MIN_WIDTH = 180;
const MAX_WIDTH = 520;

type Side = 'left' | 'right';

const Tab = ({
  handleDragStart,
  handleDragEnd,
  handleDoubleClick,
  isDragging, // 1. Pass down the global dragging state from your parent container
}: {
  handleDragStart: (file: FileEntry, x: number, y: number) => void;
  handleDragEnd: (x: number, y: number) => void;
  handleDoubleClick?: (file: FileEntry) => void;
  isDragging: boolean; // Add to type signature
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [side, setSide] = useState<Side>('left');   // ← default LEFT
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const isResizingRef = useRef(false);
  const startXRef = useRef(0);
  const startWidthRef = useRef(DEFAULT_WIDTH);
  const panelRef = useRef<HTMLDivElement>(null);

  // 2. Automatically close the panel drawer state the moment dragging begins
  useEffect(() => {
    if (isDragging) {
      setIsOpen(false);
    }
  }, [isDragging]);

  useEffect(() => {
    // If pinned or if the user is currently dragging an element, turn off the mouse hit-tests
    if (isPinned || isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const distFromLeft  = e.clientX;
      const distFromRight = window.innerWidth - e.clientX;

      if (side === 'left') {
        if (distFromLeft  < SNAP_THRESHOLD)    setIsOpen(true);
        else if (distFromLeft > width + 20)    setIsOpen(false);
      } else {
        if (distFromRight < SNAP_THRESHOLD)    setIsOpen(true);
        else if (distFromRight > width + 20)   setIsOpen(false);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [width, side, isPinned, isDragging]);

  const onResizeMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    isResizingRef.current = true;
    startXRef.current = e.clientX;
    startWidthRef.current = width;

    const onMouseMove = (e: MouseEvent) => {
      if (!isResizingRef.current) return;
      const delta = side === 'right'
        ? startXRef.current - e.clientX
        : e.clientX - startXRef.current;
      const newWidth = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, startWidthRef.current + delta));
      setWidth(newWidth);
    };

    const onMouseUp = () => {
      isResizingRef.current = false;
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }, [width, side]);

  const togglePin = () => {
    setIsPinned(p => {
      if (!p) setIsOpen(true);
      return !p;
    });
  };

  const toggleSide = () => {
    setSide(s => s === 'right' ? 'left' : 'right');
    if (!isPinned) setIsOpen(false);
  };

  const translateOut = side === 'right' ? 'translateX(100%)' : 'translateX(-100%)';
  
  // 3. If dragging is active, the panel shouldn't be visible even if it's "pinned"
  const panelVisible = (isOpen || isPinned) && !isDragging;

  return (
    <>
      {/* ── Faint edge indicator (Hidden completely if panel is visible OR if dragging) ── */}
      {!panelVisible && !isDragging && (
        <div
          className="fixed top-0 h-full z-30 flex items-center pointer-events-none"
          style={{ [side]: 0, width: '6px' }}
        >
          <div
            className="h-full w-full rounded-r"
            style={{
              background: side === 'left'
                ? 'linear-gradient(to right, rgba(99,102,241,0.18), transparent)'
                : 'linear-gradient(to left,  rgba(99,102,241,0.18), transparent)',
            }}
          />
        </div>
      )}

      {/* ── Invisible hover trigger strip (Deactivated completely when dragging) ── */}
      {!panelVisible && !isDragging && (
        <div
          className="fixed top-0 h-full z-40 cursor-pointer"
          style={{ [side]: 0, width: '20px' }}
          onMouseEnter={() => setIsOpen(true)}
        />
      )}

      {/* ── Panel ── */}
      <div
        ref={panelRef}
        className="fixed top-0 h-full z-50 flex"
        style={{
          [side]: 0,
          width: `${width}px`,
          transform: panelVisible ? 'translateX(0)' : translateOut,
          transition: isResizingRef.current ? 'none' : 'transform 0.22s cubic-bezier(0.4,0,0.2,1)',
          willChange: 'transform',
          flexDirection: side === 'right' ? 'row' : 'row-reverse',
          // 4. Fully drop interaction states so window drops directly beneath it work flawlessly
          pointerEvents: panelVisible ? 'auto' : 'none', 
        }}
      >
        {/* Resize handle */}
        <div
          onMouseDown={onResizeMouseDown}
          className="w-1.5 h-full shrink-0 group relative"
          style={{ cursor: 'ew-resize' }}
        >
          <div className="absolute inset-y-0 left-0 w-full bg-neutral-600 opacity-0 group-hover:opacity-100 transition-opacity duration-150 rounded" />
          <div className="absolute inset-y-0 -left-2 -right-2" />
        </div>

        {/* Panel body */}
        <div
          className="flex-1 h-full overflow-hidden flex flex-col"
          style={{
            background: 'rgba(11,11,15,0.97)',
            backdropFilter: 'blur(20px)',
            borderLeft:  side === 'right' ? '1px solid rgba(255,255,255,0.07)' : 'none',
            borderRight: side === 'left'  ? '1px solid rgba(255,255,255,0.07)' : 'none',
            boxShadow: side === 'right'   ? '-8px 0 32px rgba(0,0,0,0.5)' : '8px 0 32px rgba(0,0,0,0.5)',
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-4 py-3 shrink-0"
            style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
          >
            <span className="text-xs font-semibold tracking-widest uppercase text-neutral-400">
              Files
            </span>

            <div className="flex items-center gap-2">
              {/* Switch side */}
              <button
                onClick={toggleSide}
                title={`Move to ${side === 'right' ? 'left' : 'right'}`}
                className="w-6 h-6 flex items-center justify-center rounded text-neutral-500 hover:text-neutral-200 hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                {side === 'right' ? (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M8 2L4 6L8 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                ) : (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M4 2L8 6L4 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </button>

              {/* Pin */}
              <button
                onClick={togglePin}
                title={isPinned ? 'Unpin' : 'Pin'}
                className={`w-6 h-6 flex items-center justify-center rounded transition-colors cursor-pointer
                  ${isPinned
                    ? 'text-blue-400 bg-blue-500/15 hover:bg-blue-500/25'
                    : 'text-neutral-500 hover:text-neutral-200 hover:bg-neutral-800'
                  }`}
              >
                <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
                  {isPinned ? (
                    <path d="M6.5 1L9.5 4L7 5.5L7 8.5L5.5 10L4 8.5L4 5.5L1.5 4L4.5 1Z" fill="currentColor"/>
                  ) : (
                    <path d="M6.5 1L9.5 4L7 5.5L7 8.5L5.5 10L4 8.5L4 5.5L1.5 4L4.5 1Z" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round"/>
                  )}
                </svg>
              </button>

              {/* Close */}
              {(isOpen || isPinned) && (
                <button
                  onClick={() => { if (!isPinned) setIsOpen(false); setIsPinned(false); }}
                  className="w-6 h-6 flex items-center justify-center rounded text-neutral-500 hover:text-red-400 hover:bg-neutral-800 transition-colors cursor-pointer"
                  title="Close"
                >
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                    <path d="M1.5 1.5l7 7M8.5 1.5l-7 7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden">
            <ItemContainer
              handleDragStart={handleDragStart}
              handleDragEnd={handleDragEnd}
              handleDoubleClick={handleDoubleClick}
            />
          </div>
        </div>
      </div>
    </>
  );
};

export default Tab;