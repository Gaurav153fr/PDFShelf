import { useEffect, useState, useCallback, useMemo, useRef, memo } from "react";
import { invoke } from "@tauri-apps/api/core";
import PdfCover from "../components/PDFCover";
import PDFView from "../components/PDFView";
import PDFpage from "./PDFpage";
import { X, Files, Plus, SettingsIcon, Folder, PanelRightClose, PanelRightOpen, ArrowRight, ChevronDown, ChevronRight, Pin, Filter, RefreshCw, SlidersHorizontal } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { listen } from "@tauri-apps/api/event";
import { changeLastViewed, getAllPDF, scanNew, createPDF, pdfExistOrNot, getScanFolders, toggleBookmark } from "../db/database";
import { toast } from "sonner";
import { Link, useNavigate } from "react-router-dom";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ContextMenu, ContextMenuContent, ContextMenuGroup, ContextMenuItem, ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger, ContextMenuTrigger } from "@/components/ui/context-menu";
import { SearchBar } from "@/components/SearchBar";
import { Button, buttonVariants } from "@/components/ui/button";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { Rnd } from "react-rnd";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

interface TabEntry {
  id: number;
  name: string;
  path: string;
  split: string;
}

interface ScanProgress {
  current_file: string;
  total_found: number;
  done: boolean;
}

const FileCard = memo(({
  file,
  isSelected,
  onSelect,
  onDoubleClick,
  handleSplit,
  navigate,
  onToggleBookmark
}: any) => (
  <ContextMenu>
    <ContextMenuTrigger
      className="flex flex-col p-3 border transition-all cursor-pointer min-w-[160px] max-w-[160px] group relative"
      style={{
        borderColor: isSelected ? "var(--primary)" : "var(--border)",
        backgroundColor: isSelected ? "var(--primary-glow, rgba(var(--primary-rgb), 0.1))" : "var(--card)",
        borderRadius: "var(--radius)"
      }}
      onClick={onSelect}
      onDoubleClick={onDoubleClick}
    >
      <div className="w-full h-40 mb-3 shrink-0 rounded overflow-hidden flex items-center justify-center transition-transform group-hover:scale-[1.02]" style={{ backgroundColor: "var(--bg-secondary, #12141d)" }}>
        <PdfCover filePath={file.path} thumbnailPath={file.thumbnailPath} id={file.id} />
      </div>
      <div className="flex flex-col truncate w-full">
        <span className="font-bold truncate text-sm" style={{ color: "var(--text)" }}>{file.name}</span>
        <span className="text-[10px] text-muted-foreground truncate mt-1">{file.lastViewed == null ? "new" : file.lastViewed}</span>
      </div>
    </ContextMenuTrigger>

    <ContextMenuContent 
      className="w-48 border transition-all"
      style={{ backgroundColor: "var(--card)", borderColor: "var(--border)", color: "var(--text)" }}
    >
      <ContextMenuGroup>
        <ContextMenuItem className="hover:bg-muted-foreground/10 focus:bg-muted-foreground/10 cursor-pointer" onClick={() => navigate('/test')}>Open in Space</ContextMenuItem>
        <ContextMenuItem className="hover:bg-muted-foreground/10 focus:bg-muted-foreground/10 cursor-pointer" onClick={(e) => { e.stopPropagation(); onToggleBookmark && onToggleBookmark(file.id, file.bookmarked); }}>{file.bookmarked === 1 ? 'Unpin' : 'Pin to top'}</ContextMenuItem>
        <ContextMenuItem className="hover:bg-muted-foreground/10 focus:bg-muted-foreground/10 cursor-pointer">Remove file</ContextMenuItem>
        <ContextMenuItem className="hover:bg-muted-foreground/10 focus:bg-muted-foreground/10 cursor-pointer">Reveal in Explorer</ContextMenuItem>
        <ContextMenuSub>
          <ContextMenuSubTrigger className="focus:bg-muted-foreground/10 cursor-pointer">Layout</ContextMenuSubTrigger>
          <ContextMenuSubContent 
            className="w-44 border transition-all"
            style={{ backgroundColor: "var(--card)", borderColor: "var(--border)", color: "var(--text)" }}
          >
            <ContextMenuGroup>
              <ContextMenuItem className="focus:bg-muted-foreground/10 cursor-pointer" onClick={() => handleSplit("vertical", file.name, file.path)}>Open vertical split</ContextMenuItem>
              <ContextMenuItem className="focus:bg-muted-foreground/10 cursor-pointer" onClick={() => handleSplit("floating", file.name, file.path)}>Open Floating</ContextMenuItem>
            </ContextMenuGroup>
          </ContextMenuSubContent>
        </ContextMenuSub>
      </ContextMenuGroup>
    </ContextMenuContent>
  </ContextMenu>
));

const FileRow = memo(({
  file,
  isSelected,
  onSelect,
  onDoubleClick,
  handleSplit,
  isSplit,
  navigate,
  onToggleBookmark
}: any) => (
  <>
    {isSplit ? (
      <ContextMenu>
        <ContextMenuTrigger
          className="flex p-3 border transition-all cursor-pointer max-w-full"
          style={{
            borderColor: isSelected ? "var(--primary)" : "var(--border)",
            backgroundColor: isSelected ? "var(--primary-glow, rgba(var(--primary-rgb), 0.1))" : "transparent",
            borderRadius: "var(--radius)"
          }}
          onClick={onSelect}
          onDoubleClick={onDoubleClick}
        >
          <div className="w-12 h-16 mr-4 shrink-0 rounded overflow-hidden" style={{ backgroundColor: "var(--bg-secondary, #12141d)" }}>
            <PdfCover filePath={file.path} thumbnailPath={file.thumbnailPath} id={file.id} />
          </div>
          <div className="flex flex-col truncate flex-1 justify-center">
            <span className="font-bold truncate text-sm" style={{ color: "var(--text)" }}>{file.name}</span>
            <span className="text-xs text-muted-foreground mt-1">
              {file.lastViewed == null ? "new" : "Opened: " + file.lastViewed}
            </span>
          </div>
        </ContextMenuTrigger>

        <ContextMenuContent 
          className="w-48 border transition-all"
          style={{ backgroundColor: "var(--card)", borderColor: "var(--border)", color: "var(--text)" }}
        >
          <ContextMenuGroup>
            <ContextMenuItem className="hover:bg-muted-foreground/10 focus:bg-muted-foreground/10 cursor-pointer" onClick={() => navigate('/test')}>Open in Space</ContextMenuItem>
        <ContextMenuItem className="hover:bg-muted-foreground/10 focus:bg-muted-foreground/10 cursor-pointer" onClick={(e) => { e.stopPropagation(); onToggleBookmark && onToggleBookmark(file.id, file.bookmarked); }}>{file.bookmarked === 1 ? 'Unpin' : 'Pin to top'}</ContextMenuItem>
            <ContextMenuItem className="hover:bg-muted-foreground/10 focus:bg-muted-foreground/10 cursor-pointer">Remove file</ContextMenuItem>
            <ContextMenuItem className="hover:bg-muted-foreground/10 focus:bg-muted-foreground/10 cursor-pointer">Blacklist folder</ContextMenuItem>
            <ContextMenuItem className="hover:bg-muted-foreground/10 focus:bg-muted-foreground/10 cursor-pointer">Reveal in Explorer</ContextMenuItem>
            <ContextMenuSub>
              <ContextMenuSubTrigger className="focus:bg-muted-foreground/10 cursor-pointer">Layout</ContextMenuSubTrigger>
              <ContextMenuSubContent 
                className="w-44 border transition-all"
                style={{ backgroundColor: "var(--card)", borderColor: "var(--border)", color: "var(--text)" }}
              >
                <ContextMenuGroup>
                  <ContextMenuItem className="focus:bg-muted-foreground/10 cursor-pointer" onClick={() => handleSplit("vertical", file.name, file.path)}>Open vertical split</ContextMenuItem>
                  <ContextMenuItem className="focus:bg-muted-foreground/10 cursor-pointer" onClick={() => handleSplit("floating", file.name, file.path)}>Open Floating</ContextMenuItem>
                </ContextMenuGroup>
              </ContextMenuSubContent>
            </ContextMenuSub>
          </ContextMenuGroup>
        </ContextMenuContent>
      </ContextMenu>
    ) : (
      <div 
        onDoubleClick={onDoubleClick} 
        className="cursor-pointer border p-3 line-clamp-2 truncate transition-all text-sm" 
        style={{ borderColor: "var(--border)", color: "var(--text)", borderRadius: "var(--radius)", backgroundColor: "var(--card)" }}
      >
        <p>{file.name}</p>
      </div>
    )}
  </>
));

const PreviewPanel = memo(({ path }: { path: string | null }) => {
  if (!path) return null;
  return <PDFView path={path} />;
});

const PDFTab = memo(({ path, active, split }: { path: string; active: boolean, split: string }) => {
  const [splitPath, setSplitPath] = useState<string[]>([path]);

  const handleAddToSplit = (newPath: string) => {
    setSplitPath((prev) => [...prev, newPath]);
  };

  const handleSplits = () => {
    switch (split) {
      case "none":
        return <PDFpage path={path} />;
      case "vertical":
        return (
          <div className="w-full h-full flex gap-1">
            {splitPath.map((e, idx) => (
              <div key={`${e}-${idx}`} className="flex-1 h-full relative border" style={{ borderColor: "var(--border)" }}>
                <PDFpage path={e} />
                <Button 
                  variant="destructive" 
                  size="sm" 
                  className="absolute bottom-6 left-6 shadow-lg z-10" 
                  onClick={() => setSplitPath((prev) => prev.filter((_, i) => i !== idx))}
                >
                  Close Pane
                </Button>
              </div>
            ))}
            {splitPath.length < 3 && (
              <div className="flex-1 h-full border overflow-auto" style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}>
                <Home isSplit={true} addToSplit={handleAddToSplit} />
              </div>
            )}
          </div>
        );

      case "floating":
        return (
          <div 
            className="relative w-full h-[calc(100vh-40px)] overflow-hidden"
            style={{ backgroundColor: "var(--background)" }}
          >
            {splitPath.map((e, idx) => (
              <Rnd
                key={`${e}-${idx}`}
                default={{
                  x: 50 + idx * 40,
                  y: 50 + idx * 40,
                  width: 500,
                  height: 600,
                }}
                minWidth={300}
                minHeight={300}
                bounds="parent"
                dragHandleClassName="drag-handle"
                className="flex flex-col shadow-2xl overflow-hidden z-10 hover:z-20 border transition-shadow"
                style={{ backgroundColor: "var(--card)", borderColor: "var(--border)", borderRadius: "var(--radius)" }}
              >
                <div 
                  className="drag-handle flex items-center justify-between px-3 py-2 cursor-move border-b select-none"
                  style={{ backgroundColor: "var(--bg-secondary, rgba(0,0,0,0.05))", borderColor: "var(--border)" }}
                >
                  <span className="text-xs font-medium truncate max-w-[250px]" style={{ color: "var(--text)" }}>
                    {e.split(/[\\/]/).pop()}
                  </span>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-6 w-6 text-muted-foreground hover:text-red-500 hover:bg-muted-foreground/10" 
                    onClick={() => setSplitPath((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <X size={14} />
                  </Button>
                </div>
                <div className="flex-1 w-full overflow-hidden">
                  <PDFpage path={e} />
                </div>
              </Rnd>
            ))}

            {splitPath.length < 3 && (
              <Rnd
                default={{
                  x: 600,
                  y: 50,
                  width: 450,
                  height: 600,
                }}
                bounds="parent"
                dragHandleClassName="launcher-handle"
                className="flex flex-col shadow-2xl overflow-hidden z-0 border"
                style={{ backgroundColor: "var(--card)", borderColor: "var(--primary)", borderRadius: "var(--radius)" }}
              >
                <div 
                  className="launcher-handle px-3 py-2 cursor-move text-xs font-bold border-b select-none flex items-center gap-2"
                  style={{ backgroundColor: "var(--primary-glow, rgba(0,0,0,0.1))", borderColor: "var(--primary)", color: "var(--primary)" }}
                >
                  <Plus size={12} /> Add PDF to Workspace Panel
                </div>
                <div className="flex-1 overflow-auto">
                  <Home isSplit={true} addToSplit={handleAddToSplit} />
                </div>
              </Rnd>
            )}
          </div>
        );
      default:
        return (<div style={{ color: "var(--text)" }}>Unknown split configuration</div>);
    }
  };

  return (
    <div className={`h-full w-full ${active ? "block" : "hidden"}`}>
      {handleSplits()}
    </div>
  );
});

const Home = ({ isSplit = false, addToSplit }: { isSplit: boolean, addToSplit?: (path: string) => void }) => {
  const navigate = useNavigate();
  const [files, setFiles] = useState<any[]>([]);
  const [currentSelectedId, setCurrentSelectedId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [tabs, setTabs] = useState<TabEntry[]>([]);
  const [activeTab, setActiveTab] = useState<number | "HOME">("HOME");
  const [configuredFolders, setConfiguredFolders] = useState<any[]>([]);
  const [showPreviewPanel, setShowPreviewPanel] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isScanning, setIsScanning] = useState(false);
  const [collapsed, setCollapsed] = useState({ pinned: false, recent: false, folders: false });
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filterTags, setFilterTags] = useState<string[]>([]);
  const [sizeRange, setSizeRange] = useState<number[]>([0, 1000]);
  const [renderLimit, setRenderLimit] = useState(30);
  const observerTarget = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting) {
          setRenderLimit(prev => prev + 30);
        }
      },
      { threshold: 0.1 }
    );
    if (observerTarget.current) observer.observe(observerTarget.current);
    return () => observer.disconnect();
  }, [activeTab]);
  const toastIdRef = useRef<string | number | null>(null);

  const openInTabRef = useRef<((path: string, name: string, id?: number) => Promise<void>) | undefined>(undefined);

  const loadFolders = useCallback(async () => {
    try {
      const dbFolders = await getScanFolders();
      setConfiguredFolders(dbFolders);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const refreshFiles = useCallback(async () => {
    const data = await getAllPDF();
    setFiles(data);
    setIsLoading(false);
    return data;
  }, []);

  const openInTab = useCallback(async (path: string, name: string, id?: number) => {
    const ext = path.split('.').pop()?.toLowerCase() || '';
    if (ext !== 'pdf') {
      try {
        const { openUrl } = await import('@tauri-apps/plugin-opener');
        await openUrl(path);
        if (id) {
          await changeLastViewed(id);
          refreshFiles();
        }
      } catch (err) {
        console.error("Failed to open externally", err);
      }
      return;
    }

    const newID = tabs.length > 0 ? tabs[tabs.length - 1].id + 1 : 1;
    setTabs(prev => [...prev, { id: newID, path, name, split: "none" }]);
    setActiveTab(newID);

    let currentId = id;
    if (!currentId) {
      const exists = await pdfExistOrNot(path);
      if (!exists) await createPDF(name, path, new Date().toISOString(), new Date().toISOString(), 10);
      const data = await refreshFiles();
      currentId = data.find(f => f.path === path)?.id;
    }

    if (currentId) {
      await changeLastViewed(currentId);
      refreshFiles();
    }
  }, [tabs, refreshFiles]);

  openInTabRef.current = openInTab;

  const handleScan = useCallback(async () => {
    setIsScanning(true);
    try { await scanNew(); } catch (e) { console.error(e); }
    // isScanning will be set false by scan-progress done event
  }, []);

  const closeTab = useCallback((e: React.MouseEvent, tabId: number) => {
    e.stopPropagation();
    setTabs(prev => {
      const filtered = prev.filter(t => t.id !== tabId);
      if (activeTab === tabId) {
        setActiveTab("HOME");
      }
      return filtered;
    });
  }, [activeTab]);

  const [sortKey, setSortKey] = useState<string>("");

  const handleSorting = useCallback((key: string) => {
    setSortKey(key);
  }, []);

  const handleToggleBookmark = useCallback(async (id: number, status: number) => {
    await toggleBookmark(id, status);
    refreshFiles();
  }, [refreshFiles]);

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    files.forEach(f => {
      if (f.tags) {
        f.tags.split(',').forEach((t: string) => tags.add(t.trim()));
      }
    });
    return Array.from(tags).filter(Boolean);
  }, [files]);

  const pinnedFiles = useMemo(() => files.filter(f => f.bookmarked === 1), [files]);

  const visibleFiles = useMemo(() => {
    let result = files.filter(f =>
      f.name.toLowerCase().includes(search.toLowerCase())
    );

    if (filterTags.length > 0) {
      result = result.filter(f => {
        if (!f.tags) return false;
        const fTags = f.tags.split(',').map((t: string) => t.trim());
        return filterTags.every(tag => fTags.includes(tag));
      });
    }

    result = result.filter(f => {
      const sizeMB = f.sizeBytes / (1024 * 1024);
      return sizeMB >= sizeRange[0] && sizeMB <= sizeRange[1];
    });

    switch (sortKey) {
      case "alphabetically":
        result = [...result].sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "last_opened":
        result = [...result].sort((a, b) => {
          const tA = a.lastViewed ? new Date(a.lastViewed).getTime() : 0;
          const tB = b.lastViewed ? new Date(b.lastViewed).getTime() : 0;
          return tB - tA;
        });
        break;
    }

    return result;
  }, [files, search, sortKey]);
  
  const recentFiles = useMemo(() => {
      return [...files].sort((a, b) => {
          const tA = a.lastViewed ? new Date(a.lastViewed).getTime() : 0;
          const tB = b.lastViewed ? new Date(b.lastViewed).getTime() : 0;
          return tB - tA;
      }).slice(0, 8);
  }, [files]);

  const selectedFile = useMemo(
    () => currentSelectedId != null ? files.find(f => f.id === currentSelectedId) ?? null : null,
    [files, currentSelectedId]
  );

  useEffect(() => {
    handleScan();
    refreshFiles();
    loadFolders();

    const checkArgs = async () => {
      try {
        const args = await invoke<string[]>("get_cli_args");
        if (args && args.length > 1) {
          for (let i = 1; i < args.length; i++) {
            const filePath = args[i];
            if (filePath && !filePath.startsWith("--") && filePath.toLowerCase().endsWith(".pdf")) {
              const fileName = filePath.split(/[\\/]/).pop() || "External PDF";
              openInTabRef.current?.(filePath, fileName);
            }
          }
        }
      } catch (e) {
        console.error(e);
      }
    };
    checkArgs();
  }, [loadFolders]);

  useEffect(() => {
    const unlisten = listen<string>("open-file", event => {
      const filePath = event.payload;
      const fileName = filePath.split(/[\\/]/).pop() || "External PDF";
      openInTabRef.current?.(filePath, fileName);
    });
    
    const unlistenScan = listen<ScanProgress>("scan-progress", event => {
      const { current_file, total_found, done } = event.payload;
      if (done) {
        setIsScanning(false);
        if (toastIdRef.current !== null) {
          toast.success(`Scanning complete! Found ${total_found} files.`, { id: toastIdRef.current });
          toastIdRef.current = null;
          window.dispatchEvent(new Event('files-updated'));
        }
      } else {
        if (toastIdRef.current === null) {
          toastIdRef.current = toast.loading(`Scanning... Found ${total_found} files`, {
            description: current_file
          });
        } else {
          toast.loading(`Scanning... Found ${total_found} files`, { 
            id: toastIdRef.current,
            description: current_file
          });
        }
      }
    });

    return () => { 
      unlisten.then(f => f()); 
      unlistenScan.then(f => f());
    };
  }, []);

  useEffect(() => {
    const handleFilesUpdated = () => {
      refreshFiles();
      loadFolders();
    };
    window.addEventListener('files-updated', handleFilesUpdated);
    return () => {
      window.removeEventListener('files-updated', handleFilesUpdated);
    };
  }, [refreshFiles, loadFolders]);

  const handleSplit = (split: string, name: string, path: string) => {
    const newID = tabs.length > 0 ? tabs[tabs.length - 1].id + 1 : 1;
    setTabs((prev) => [...prev, { id: newID, name, path, split }]);
    setActiveTab(newID);
  };

  return (
    <div 
      className="flex flex-col h-screen w-screen overflow-hidden p-0 m-0 transition-colors duration-200"
      style={{ backgroundColor: "var(--background)", color: "var(--text)" }}
    >
      

      {isSplit && (
        <div 
          className="text-xs px-4 py-1.5 font-medium border-b"
          style={{ backgroundColor: "var(--primary-glow, rgba(0,0,0,0.05))", borderColor: "var(--border)", color: "var(--primary)" }}
        >
          Select any file to open in split screen 
        </div>
      )}

      {/* TAB BAR */}
      {!isSplit && (
        <div 
          className="flex border-b h-10 items-center select-none"
          style={{ backgroundColor: "var(--background, #111)", borderColor: "var(--border)" }}
        >
          {tabs.map(tab => (
            <div
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="flex items-center gap-2 px-4 h-full cursor-pointer border-r text-sm max-w-[200px] transition-all"
              style={{ 
                borderColor: "var(--border)",
                backgroundColor: activeTab === tab.id ? "var(--background)" : "transparent",
                color: activeTab === tab.id ? "var(--primary)" : "var(--text-muted)"
              }}
            >
              <span className="truncate flex-1 font-medium">{tab.name}</span>
              <X 
                size={14} 
                className="hover:text-red-500 transition-colors" 
                onClick={e => closeTab(e, tab.id)} 
              />
            </div>
          ))}

          <div
            onClick={() => setActiveTab("HOME")}
            className="flex items-center gap-2 px-4 h-full cursor-pointer border-r text-sm transition-all font-medium"
            style={{
              borderColor: "var(--border)",
              backgroundColor: activeTab === "HOME" ? "var(--background)" : "transparent",
              color: activeTab === "HOME" ? "var(--primary)" : "var(--text-muted)"
            }}
          >
            {tabs.length > 0 ? <Plus size={14} /> : <><Files size={14} /> Library</>}
          </div>
          
          <div className="ml-auto px-4">
            <Link className="text-xs font-semibold hover:underline" style={{ color: "var(--primary)" }} to="/test">SPACES</Link>
          </div>
        </div>
      )}

      {/* CONTENT AREA */}
      <div className="flex-1 flex flex-col min-h-0 relative">

        {/* LIBRARY VIEW */}
        <div className={`h-full p-6 flex flex-col min-h-0 ${activeTab === "HOME" ? "flex" : "hidden"}`}>
          <div className="flex flex-wrap justify-between items-center w-full gap-4 mb-6 shrink-0">
            <div className="flex flex-wrap items-center gap-3">
              <SearchBar setSearch={setSearch} total={visibleFiles.length} />

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="icon" onClick={handleScan} disabled={isScanning} style={{ borderColor: "var(--border)", color: "var(--text)" }}>
                    <RefreshCw size={16} className={isScanning ? "animate-spin" : ""} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Manual Scan</TooltipContent>
              </Tooltip>

              <Link 
                className={buttonVariants({ variant: "outline", size: "icon" })} 
                style={{ borderColor: "var(--border)", color: "var(--text)" }}
                to="/settings"
              >
                <SettingsIcon size={16} />
              </Link>
            </div>

            <div className="flex items-center gap-2">
              {!isSplit && (
                <Button 
                   variant="outline" 
                   size="sm" 
                   onClick={() => setShowFilterPanel(!showFilterPanel)}
                   style={{ borderColor: "var(--border)", color: "var(--text)", backgroundColor: showFilterPanel ? "var(--primary-glow, rgba(var(--primary-rgb), 0.1))" : "transparent" }}
                   className="gap-2"
                >
                  <Filter size={16} /> Filters
                </Button>
              )}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button 
                     variant="outline" 
                     size="icon" 
                     onClick={() => setShowPreviewPanel(!showPreviewPanel)}
                     style={{ borderColor: "var(--border)", color: "var(--text)", backgroundColor: showPreviewPanel ? "var(--primary-glow, rgba(var(--primary-rgb), 0.1))" : "transparent" }}
                  >
                    {showPreviewPanel ? <PanelRightClose size={18} /> : <PanelRightOpen size={18} />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent style={{ backgroundColor: "var(--card)", color: "var(--text)", borderColor: "var(--border)" }}>
                  <p>Toggle Preview Panel</p>
                </TooltipContent>
              </Tooltip>
            </div>
          </div>

          {isLoading ? (
             <div className="flex-1 flex items-center justify-center">
                <RefreshCw size={32} className="animate-spin text-muted-foreground" />
             </div>
          ) : configuredFolders.length === 0 && files.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 animate-in fade-in zoom-in duration-500">
              <div className="max-w-2xl w-full bg-card/50 backdrop-blur-md border rounded-2xl p-8 text-center shadow-2xl flex flex-col items-center" style={{ borderColor: "var(--border)", color: "var(--text)" }}>
                <div className="w-full h-48 bg-background rounded-lg flex flex-col items-center justify-center border border-dashed border-border mb-8 overflow-hidden relative">
                   <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 to-transparent"></div>
                   <Folder size={48} className="text-muted-foreground/30 mb-2" />
                   <span className="text-muted-foreground/50 text-sm font-medium">Demo Video / GIF Placeholder</span>
                </div>
                
                <h2 className="text-2xl font-bold mb-3">Welcome to your Library</h2>
                <p className="text-muted-foreground mb-8 text-sm max-w-md">
                  Let's get started by adding a folder where your files are stored. We'll scan it automatically and organize everything.
                </p>
                <div className="flex flex-row justify-center gap-4 w-full">
                  <Link 
                    to="/settings" 
                    className={buttonVariants({ variant: "default", size: "lg" })}
                    style={{ backgroundColor: "var(--primary)", color: "var(--primary-foreground)" }}
                  >
                    <Plus className="mr-2" size={18} /> Add Your First Folder
                  </Link>
                  <Link 
                    to="/settings" 
                    className={buttonVariants({ variant: "outline", size: "lg" })}
                    style={{ borderColor: "var(--border)", color: "var(--text)" }}
                  >
                    <SettingsIcon className="mr-2" size={18} /> Customize
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <ResizablePanelGroup className="flex-1 min-h-0 w-full" orientation="horizontal">
              <ResizablePanel defaultSize={showFilterPanel ? 55 : 70} className="h-full overflow-hidden mr-2 flex flex-col">
                <ScrollArea className="flex-1 h-full w-full pr-4 pb-4">
                  
                  {/* Pinned Files Row */}
                  {!isSplit && pinnedFiles.length > 0 && (
                    <div className="mb-8">
                      <div className="flex items-center mb-4 cursor-pointer hover:opacity-80" onClick={() => setCollapsed(prev => ({...prev, pinned: !prev.pinned}))}>
                        {collapsed.pinned ? <ChevronRight size={16} className="mr-2 text-muted-foreground" /> : <ChevronDown size={16} className="mr-2 text-muted-foreground" />}
                        <Pin size={16} className="mr-2 text-primary" />
                        <h2 className="text-lg font-bold tracking-tight" style={{ color: "var(--text)" }}>Pinned</h2>
                      </div>
                      {!collapsed.pinned && (
                        <ScrollArea className="w-full whitespace-nowrap rounded-lg pb-4">
                          <div className="flex w-max space-x-4">
                            {pinnedFiles.map(file => (
                              <FileCard
                                key={file.id ?? file.path}
                                file={file}
                                isSelected={file.id === currentSelectedId}
                                onSelect={() => setCurrentSelectedId(file.id ?? null)}
                                onDoubleClick={() => (isSplit && addToSplit) ? addToSplit(file.path) : openInTab(file.path, file.name, file.id)}
                                handleSplit={handleSplit}
                                navigate={navigate}
                                onToggleBookmark={handleToggleBookmark}
                              />
                            ))}
                          </div>
                          <ScrollBar orientation="horizontal" className="h-2" />
                        </ScrollArea>
                      )}
                    </div>
                  )}

                  {/* Bento Layout Row 1: Recent Files */}
                  {!isSplit && recentFiles.length > 0 && (
                    <div className="mb-8">
                      <div className="flex items-center mb-4 cursor-pointer hover:opacity-80" onClick={() => setCollapsed(prev => ({...prev, recent: !prev.recent}))}>
                        {collapsed.recent ? <ChevronRight size={16} className="mr-2 text-muted-foreground" /> : <ChevronDown size={16} className="mr-2 text-muted-foreground" />}
                        <h2 className="text-lg font-bold tracking-tight" style={{ color: "var(--text)" }}>Jump Back In</h2>
                        <ArrowRight size={16} className="ml-2 text-muted-foreground" />
                      </div>
                      {!collapsed.recent && (
                        <ScrollArea className="w-full whitespace-nowrap rounded-lg pb-4">
                          <div className="flex w-max space-x-4">
                            {recentFiles.map(file => (
                              <FileCard
                                key={file.id ?? file.path}
                                file={file}
                                isSelected={file.id === currentSelectedId}
                                onSelect={() => setCurrentSelectedId(file.id ?? null)}
                                onDoubleClick={() => (isSplit && addToSplit) ? addToSplit(file.path) : openInTab(file.path, file.name, file.id)}
                                handleSplit={handleSplit}
                                navigate={navigate}
                                onToggleBookmark={handleToggleBookmark}
                              />
                            ))}
                          </div>
                          <ScrollBar orientation="horizontal" className="h-2" />
                        </ScrollArea>
                      )}
                    </div>
                  )}

                  {/* Bento Layout Row 2: Library with Tabs */}
                  <div>
                    <Tabs defaultValue="all" className="w-full">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold tracking-tight" style={{ color: "var(--text)" }}>Library</h2>
                        <TabsList className="bg-background border border-border">
                          <TabsTrigger value="all">All</TabsTrigger>
                          <TabsTrigger value="folders">Folders</TabsTrigger>
                        </TabsList>
                      </div>
                      
                      <TabsContent value="all" className="mt-0">
                         <div style={{ display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(280px, 1fr))`, gap: "8px" }}>
                          {visibleFiles.slice(0, renderLimit).map((file: any) => (
                            <FileRow
                              key={file.id ?? file.path}
                              file={file}
                              isSelected={file.id === currentSelectedId}
                              onSelect={() => setCurrentSelectedId(file.id ?? null)}
                              onDoubleClick={() => (isSplit && addToSplit) ? addToSplit(file.path) : openInTab(file.path, file.name, file.id)}
                              handleSplit={handleSplit}
                              isSplit={!isSplit}
                              navigate={navigate}
                              onToggleBookmark={handleToggleBookmark}
                            />
                          ))}
                        </div>
                        {renderLimit < visibleFiles.length && (
                          <div ref={observerTarget} className="h-10 mt-4 flex items-center justify-center">
                            <RefreshCw size={20} className="animate-spin text-muted-foreground" />
                          </div>
                        )}
                      </TabsContent>
                      
                      <TabsContent value="folders" className="mt-0">
                         {configuredFolders.map((folder, i) => {
                            const folderFiles = visibleFiles.filter(f => f.path.startsWith(folder.path));
                            if (folderFiles.length === 0) return null;
                            return (
                               <div key={i} className="mb-6">
                                 <h3 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-2 cursor-pointer hover:text-foreground" onClick={() => setCollapsed(prev => ({...prev, folders: !prev.folders}))}>
                                    {collapsed.folders ? <ChevronRight size={14}/> : <ChevronDown size={14} />} <Folder size={14} /> {folder.path}
                                 </h3>
                                 {!collapsed.folders && (
                                   <ScrollArea className="w-full whitespace-nowrap rounded-lg pb-4">
                                    <div className="flex w-max space-x-4">
                                      {folderFiles.map(file => (
                                        <FileCard
                                          key={file.id ?? file.path}
                                          file={file}
                                          isSelected={file.id === currentSelectedId}
                                          onSelect={() => setCurrentSelectedId(file.id ?? null)}
                                          onDoubleClick={() => (isSplit && addToSplit) ? addToSplit(file.path) : openInTab(file.path, file.name, file.id)}
                                          handleSplit={handleSplit}
                                          navigate={navigate}
                                          onToggleBookmark={handleToggleBookmark}
                                        />
                                      ))}
                                    </div>
                                    <ScrollBar orientation="horizontal" className="h-2" />
                                  </ScrollArea>
                                 )}
                               </div>
                            )
                         })}
                      </TabsContent>
                    </Tabs>
                  </div>
                  
                </ScrollArea>
              </ResizablePanel>

              {showFilterPanel && (
                <>
                  <ResizableHandle withHandle style={{ backgroundColor: "var(--border)" }} className="hidden lg:flex" />
                  <ResizablePanel defaultSize={20} minSize={15} className="hidden lg:block h-full overflow-hidden px-4 border-l" style={{ borderColor: "var(--border)" }}>
                    <ScrollArea className="h-full w-full pr-4">
                      <div className="flex items-center gap-2 mb-6 font-bold text-lg">
                        <SlidersHorizontal size={18} /> Filters
                      </div>

                      <div className="space-y-6">
                        {/* Sort */}
                        <div className="space-y-2">
                          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Sort By</label>
                          <Select onValueChange={handleSorting}>
                            <SelectTrigger className="w-full bg-transparent" style={{ borderColor: "var(--border)", color: "var(--text)" }}>
                              <SelectValue placeholder="Select..." />
                            </SelectTrigger>
                            <SelectContent style={{ backgroundColor: "var(--card)", borderColor: "var(--border)", color: "var(--text)" }}>
                              <SelectGroup>
                                <SelectItem value="date_created">Date Created (Newest)</SelectItem>
                                <SelectItem value="last_opened">Last Opened</SelectItem>
                                <SelectItem value="alphabetically">Alphabetically (A-Z)</SelectItem>
                                <SelectItem value="size">Size</SelectItem>
                              </SelectGroup>
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Tags */}
                        <div className="space-y-3">
                          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Tags</label>
                          <div className="flex flex-wrap gap-2">
                            {allTags.length === 0 && <span className="text-xs text-muted-foreground">No tags found</span>}
                            {allTags.map((tag: any) => (
                              <Badge 
                                key={tag} 
                                variant={filterTags.includes(tag) ? "default" : "outline"} 
                                className="cursor-pointer transition-all"
                                onClick={() => {
                                  setFilterTags((prev: any) => prev.includes(tag) ? prev.filter((t: any) => t !== tag) : [...prev, tag])
                                }}
                              >
                                {tag}
                              </Badge>
                            ))}
                          </div>
                          {filterTags.length > 0 && (
                            <button className="text-xs text-primary hover:underline" onClick={() => setFilterTags([])}>Clear Tags</button>
                          )}
                        </div>

                        {/* Size */}
                        <div className="space-y-4">
                          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">File Size (MB)</label>
                          <Slider 
                            defaultValue={[0, 1000]} 
                            max={1000} 
                            step={10} 
                            value={sizeRange}
                            onValueChange={(val: any) => setSizeRange(val)}
                            className="my-4"
                          />
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>{sizeRange[0]} MB</span>
                            <span>{sizeRange[1] === 1000 ? "1000+ MB" : `${sizeRange[1]} MB`}</span>
                          </div>
                        </div>

                      </div>
                    </ScrollArea>
                  </ResizablePanel>
                </>
              )}
              
              {!isSplit && showPreviewPanel && (
                <>
                  <ResizableHandle withHandle style={{ backgroundColor: "var(--border)" }} className="hidden lg:flex" />
                  <ResizablePanel
                    defaultSize={25}
                    minSize={15}
                    className="hidden lg:block h-full overflow-hidden pl-2"
                  >
                    <div className="h-full w-full border rounded overflow-hidden shadow-sm" style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}>
                      <PreviewPanel path={selectedFile?.path ?? null} />
                    </div>
                  </ResizablePanel>
                </>
              )}
            </ResizablePanelGroup>
          )}
        </div>

        {/* PDF TABS */}
        {tabs.map(tab => (
          <PDFTab key={tab.id} path={tab.path} active={activeTab === tab.id} split={tab.split} />
        ))}
      </div>
    </div>
  );
};

export default Home;