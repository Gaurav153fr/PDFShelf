import { useEffect, useRef, useState, useCallback } from 'react';
import { readFile } from '@tauri-apps/plugin-fs';
import { pdfjsLib } from '@/lib/pdfSetup';
import { Toggle } from '@/components/ui/toggle';
import { Moon, Sun } from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { ScrollArea } from '@/components/ui/scroll-area';

const PDFpage = ({
  path,
  leftControls,
  rightControls,
  onHeaderMouseDown,
  dragHandleClassName,
  initialScroll = 0,
  onScrollChange,
}: {
  path: string;
  leftControls?: React.ReactNode;
  rightControls?: React.ReactNode;
  onHeaderMouseDown?: (e: React.MouseEvent) => void;
  dragHandleClassName?: string;
  initialScroll?: number;
  onScrollChange?: (scrollTop: number) => void;
}) => {
  // scrollRef  → the scrollable container (React-managed, no inner React children modified)
  // canvasRef  → the inner div where we imperatively append canvases (never touched by React)
  const scrollRef       = useRef<HTMLDivElement>(null);
  const canvasRef       = useRef<HTMLDivElement>(null);
  const pdfRef          = useRef<PDFDocumentProxy | null>(null);
  const renderIdRef     = useRef(0);
  const observerRef     = useRef<IntersectionObserver | null>(null);
  const scrollSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Tracks the live scroll value so cleanup can flush it before unmount
  const scrollTopRef    = useRef(initialScroll);

  const [darkMode, setDarkMode] = useState(false);
  const [numPages, setNumPages] = useState(0);
  const [loading, setLoading]   = useState(true);

  // Render one page into its pre-created canvas
  const renderPage = useCallback(async (
    pdf: PDFDocumentProxy,
    pageNum: number,
    canvas: HTMLCanvasElement,
  ) => {
    if (canvas.dataset.rendered === 'true') return;
    canvas.dataset.rendered = 'true';
    try {
      const page     = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1.5 });
      canvas.height  = viewport.height;
      canvas.width   = viewport.width;
      await page.render({ canvasContext: canvas.getContext('2d')!, viewport }).promise;
    } catch (err: any) {
      if (err?.name !== 'RenderingCancelledException') console.error('Page render error:', err);
    }
  }, []);

  useEffect(() => {
    if (!path) return;
    const renderId = ++renderIdRef.current;

    const load = async () => {
      try {
        setLoading(true);

        // Disconnect previous observer before touching the DOM
        observerRef.current?.disconnect();
        observerRef.current = null;

        const data = await readFile(path);
        if (renderId !== renderIdRef.current) return;

        const pdf = await pdfjsLib.getDocument({ data }).promise;
        if (renderId !== renderIdRef.current) { pdf.destroy(); return; }

        pdfRef.current = pdf;
        setNumPages(pdf.numPages);

        // ── Imperatively populate the canvas container ──────────
        const container = canvasRef.current;
        if (!container) return;

        // Clear ONLY our own imperative container, not any React-rendered siblings
        container.innerHTML = '';

        for (let p = 1; p <= pdf.numPages; p++) {
          if (renderId !== renderIdRef.current) return;

          const wrapper = document.createElement('div');
          wrapper.style.cssText = 'display:flex;justify-content:center;margin-bottom:16px;';
          wrapper.dataset.pageNum = String(p);

          const canvas = document.createElement('canvas');
          // Placeholder size keeps scroll height realistic before lazy render
          canvas.width            = 900;
          canvas.height           = 1272;
          canvas.style.cssText    = 'max-width:100%;border-radius:4px;';
          canvas.dataset.rendered = 'false';

          wrapper.appendChild(canvas);
          container.appendChild(wrapper);
        }

        setLoading(false);

        // Restore scroll position AFTER canvases exist (so scrollHeight is correct)
        if (initialScroll > 0 && scrollRef.current) {
          scrollRef.current.scrollTop = initialScroll;
        }

        // Lazy render visible pages via IntersectionObserver
        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach(entry => {
              if (!entry.isIntersecting) return;
              const wrapper = entry.target as HTMLElement;
              const p       = parseInt(wrapper.dataset.pageNum || '1', 10);
              const canvas  = wrapper.querySelector('canvas') as HTMLCanvasElement;
              if (canvas && pdfRef.current) renderPage(pdfRef.current, p, canvas);
            });
          },
          { root: scrollRef.current, rootMargin: '200px 0px', threshold: 0 }
        );

        observerRef.current = observer;
        container.querySelectorAll<HTMLElement>('[data-page-num]').forEach(el => observer.observe(el));

      } catch (err) {
        console.error('PDF load error:', err);
        setLoading(false);
      }
    };

    load();

    return () => {
      renderIdRef.current++;
      observerRef.current?.disconnect();
      observerRef.current = null;
      // Flush scroll position synchronously before the component unmounts
      if (scrollSaveTimer.current) clearTimeout(scrollSaveTimer.current);
      onScrollChange?.(scrollTopRef.current);
      if (pdfRef.current) { pdfRef.current.destroy(); pdfRef.current = null; }
      // Clear only the imperative canvas container — React never touches children inside it
      if (canvasRef.current) canvasRef.current.innerHTML = '';
    };
  }, [path]);

  const handleScroll = useCallback(() => {
    if (!scrollRef.current) return;
    scrollTopRef.current = scrollRef.current.scrollTop;
    if (!onScrollChange) return;
    if (scrollSaveTimer.current) clearTimeout(scrollSaveTimer.current);
    scrollSaveTimer.current = setTimeout(() => {
      onScrollChange(scrollTopRef.current);
    }, 300);
  }, [onScrollChange]);

  
  return (
    <div className='flex flex-col h-full'>
      {/* Toolbar */}
      <div
        className={`flex items-center justify-between px-3 py-1 bg-card border-b border-border shrink-0 ${onHeaderMouseDown ? 'cursor-grab active:cursor-grabbing' : ''} ${dragHandleClassName || ''}`}
        onMouseDown={onHeaderMouseDown}
      >
        <div className='flex items-center gap-2'>
          {leftControls}
          <span className='text-xs text-muted-foreground truncate '>{path.split(/[\\/]/).pop()}</span>
        </div>
        <div className='flex items-center gap-2'>
          {!loading && <span className='text-xs text-muted-foreground'>{numPages} pages</span>}
          <Toggle
            pressed={darkMode}
            onPressedChange={setDarkMode}
            size='sm'
            aria-label='Toggle dark mode'
            className='data-[state=on]:bg-primary data-[state=on]:text-primary-foreground gap-1.5'
          >
            {darkMode ? <Sun size={12} /> : <Moon size={12} />}
            {darkMode ? 'Light' : 'Dark'}
          </Toggle>
          {rightControls}
        </div>
      </div>

      {/* Scroll container — React only owns the loading div here */}
<ScrollArea 
  className="flex-1 h-full w-full"
  // If you need to attach the scroll listener or a ref, shadcn exposes 
  // data-radix-scroll-area-viewport. However, if your parent component 
  // needs to target the viewport directly for handling imperative scroll events:
  viewportRef={scrollRef} 
  onScroll={handleScroll}
>
  <div
    className="py-6 px-4 flex flex-col items-center"
    style={{
      // Keeping the inversion filter isolated ONLY to the actual content container
      filter: darkMode ? 'invert(1) hue-rotate(180deg)' : 'none',
      transition: 'filter 0.2s ease',
    }}
  >
    {loading && (
      <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">
        Loading...
      </div>
    )}
    
    {/* Imperative canvas container — React never touches children inside here */}
    <div ref={canvasRef} className="w-full flex flex-col items-center" />
  </div>
</ScrollArea>
    </div>
  );
};

export default PDFpage;