import { useEffect, useRef, useState } from 'react';
import { readFile } from '@tauri-apps/plugin-fs';
import { pdfjsLib } from '@/lib/pdfSetup';
import { Toggle } from '@/components/ui/toggle';
import { Moon, Sun } from 'lucide-react';
import type { RenderTask } from 'pdfjs-dist';
import { ScrollArea } from '@/components/ui/scroll-area';

const PDFpage = ({ path, leftControls, rightControls, onHeaderMouseDown, dragHandleClassName }: { path: string, leftControls?: React.ReactNode, rightControls?: React.ReactNode, onHeaderMouseDown?: (e: React.MouseEvent) => void, dragHandleClassName?: string }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const renderTaskRef = useRef<RenderTask | null>(null);
  const renderIdRef = useRef(0);
  const [darkMode, setDarkMode] = useState(false);
  const [numPages, setNumPages] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!path || !containerRef.current) return;
    const renderId = ++renderIdRef.current;

    const render = async () => {
      try {
        setLoading(true);
        const data = await readFile(path);
        if (renderId !== renderIdRef.current) return;

        const pdf = await pdfjsLib.getDocument({ data }).promise;
        if (renderId !== renderIdRef.current) return;

        setNumPages(pdf.numPages);
        containerRef.current!.innerHTML = '';

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          if (renderId !== renderIdRef.current) return;

          const page = await pdf.getPage(pageNum);
          if (renderId !== renderIdRef.current) return;

          const viewport = page.getViewport({ scale: 1.5 });

          const canvas = document.createElement('canvas');
          canvas.height = viewport.height;
          canvas.width = viewport.width;
          canvas.className = 'mb-4  rounded';
          canvas.style.maxWidth = '100%';

          containerRef.current?.appendChild(canvas);

          const context = canvas.getContext('2d')!;

          if (renderTaskRef.current) {
            renderTaskRef.current.cancel();
            renderTaskRef.current = null;
          }

          const renderTask = page.render({ canvasContext: context, viewport });
          renderTaskRef.current = renderTask;

          try {
            await renderTask.promise;
          } catch (err: any) {
            if (err?.name === 'RenderingCancelledException') return;
            throw err;
          }

          renderTaskRef.current = null;
        }
        setLoading(false);
      } catch (err) {
        console.error('PDF render error:', err);
        setLoading(false);
      }
    };

    render();

    return () => {
      renderIdRef.current++;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }
      if (containerRef.current) containerRef.current.innerHTML = '';
    };
  }, [path]);

  return (
    <div className='flex flex-col h-full  ' >

      {/* Toolbar */}
      <div 
        className={`flex items-center justify-between px-3 py-1 bg-[#111] border-b border-gray-800 shrink-0 ${onHeaderMouseDown ? 'cursor-grab active:cursor-grabbing' : ''} ${dragHandleClassName || ''}`}
        onMouseDown={onHeaderMouseDown}
      >
        <div className='flex items-center gap-2'>
          {leftControls}
          <span className='text-xs text-gray-400 truncate max-w-md'>{path.split(/[\\/]/).pop()}</span>
        </div>
        <div className='flex items-center gap-2'>
          {!loading && <span className='text-xs text-gray-500'>{numPages} pages</span>}
          <Toggle
            pressed={darkMode}
            onPressedChange={setDarkMode}
            size='sm'
            aria-label='Toggle dark mode'
            className='data-[state=on]:bg-indigo-600 data-[state=on]:text-white gap-1.5'
          >
            {darkMode ? <Sun size={12} /> : <Moon size={12} />}
            {darkMode ? 'Light' : 'Dark'}
          </Toggle>
          {rightControls}
        </div>
      </div>

      {/* PDF Canvas Area — background stays dark always */}
      <ScrollArea className='flex-1 overflow-y-auto py-6 px-4'>
        {loading && (
          <div className='flex items-center justify-center h-full text-gray-500 text-sm'>
            Loading...
          </div>
        )}
        <div
          ref={containerRef}
          className='flex flex-col items-center'
          style={{
            // Only invert the canvases, not the background
            filter: darkMode ? 'invert(1) hue-rotate(180deg)' : 'none',
            transition: 'filter 0.2s ease'
          }}
        />
      </ScrollArea>
    </div>
  );
};

export default PDFpage;