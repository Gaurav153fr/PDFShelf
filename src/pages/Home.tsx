import { useEffect, useState, useCallback, useMemo, useRef, memo } from "react";
import { invoke } from "@tauri-apps/api/core";
import PdfCover from "../components/PDFCover";
import PDFView from "../components/PDFView";
import PDFpage from "./PDFpage";
import { X, Files, Plus, SettingsIcon, MinusIcon, PlusIcon } from "lucide-react";
import { listen } from "@tauri-apps/api/event";
import { changeLastViewed, getAllPDF, scanNew, createPDF, pdfExistOrNot } from "../db/database";
import { Link } from "react-router-dom";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ContextMenu, ContextMenuContent, ContextMenuGroup, ContextMenuItem, ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger, ContextMenuTrigger } from "@/components/ui/context-menu";
import { SearchBar } from "@/components/SearchBar";
import { Button, buttonVariants } from "@/components/ui/button";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { ButtonGroup } from "@/components/ui/button-group";
import { Rnd } from "react-rnd";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

// Define structured interface for Tab


// ─── Memoized file row ────────────────────────────────────────────────────────
const FileRow = memo(({
  file,
  isSelected,
  onSelect,
  onDoubleClick,
  handleSplit,isSplit
}: {
  file: any;
  isSelected: boolean;
  onSelect: () => void;
  onDoubleClick: () => void;
  handleSplit: (split: string, name: string, path: string) => void,
  isSplit:boolean
}) => (
<>
  {isSplit?(
  <ContextMenu>
    <ContextMenuTrigger
      className={`flex p-3 border cursor-pointer max-w-full ${isSelected ? "border-indigo-600" : "border-[#1f0a5c]"}`}
      onClick={onSelect}
      onDoubleClick={onDoubleClick}
    >
      <div className="w-12 h-16 mr-4 bg-gray-900">
        <PdfCover filePath={file.path} thumbnailPath={file.thumbnailPath} id={file.id} />
      </div>
      <div className="flex flex-col truncate">
        <span className="font-bold truncate">{file.name}</span>
        <span className="text-xs text-gray-400">{file.createdAt}</span>
        <span className="text-xs text-gray-400">
          {file.lastViewed == null ? "new" : "Last opened: " + file.lastViewed}
        </span>
        <span className="text-xs text-gray-400">{file.path}</span>
      </div>
    </ContextMenuTrigger>

    <ContextMenuContent className="w-48 bg-black text-white">
      <ContextMenuGroup>
        <ContextMenuItem>Remove file</ContextMenuItem>
        <ContextMenuItem>Blacklist folder</ContextMenuItem>
        <ContextMenuItem>Reveal in Explorer</ContextMenuItem>
        <ContextMenuItem>Properties</ContextMenuItem>
        <ContextMenuSub>
          <ContextMenuSubTrigger>Layout</ContextMenuSubTrigger>
          <ContextMenuSubContent className="w-44 bg-black text-white">
            <ContextMenuGroup>
              <ContextMenuItem onClick={() => handleSplit("vertical", file.name, file.path)}>Open vertical split</ContextMenuItem>
              <ContextMenuItem>Open horizontal split</ContextMenuItem>
              <ContextMenuItem onClick={() => handleSplit("floating", file.name, file.path)}>Open Floating</ContextMenuItem>
            </ContextMenuGroup>
          </ContextMenuSubContent>
        </ContextMenuSub>
      </ContextMenuGroup>
    </ContextMenuContent>
  </ContextMenu>
  ):(
    <div onDoubleClick={onDoubleClick} className= " cursor-pointer border border-gray-600 p-3 line-clamp-2 truncate" >
      <p >{file.name}</p>
    </div>
  )}
</>));

// ─── Memoized preview panel ───────────────────────────────────────────────────
const PreviewPanel = memo(({ path }: { path: string | null }) => {
  if (!path) return null;
  return <PDFView path={path} />;
});

// ─── Memoized PDF tab ─────────────────────────────────────────────────────────
const PDFTab = memo(({ path, active, split }: { path: string; active: boolean, split: string }) => {
  const [splitPath, setSplitPath] = useState<string[]>([path])

  const handleAddToSplit = (newPath: string) => {
    setSplitPath((prev) => [...prev, newPath])
  }

  const handleSplits = () => {
    switch (split) {
      case "none":
        return <PDFpage path={path} />
      case "vertical":
        return (
          <div className=" w-full flex">
          
            {splitPath.map((e, idx) => (
              <div key={`${e}-${idx}`} className="flex-1 h-full relative">
                <PDFpage path={e} />
                <Button variant="destructive" size="sm" className="absolute bottom-20 left-0" onClick={() => setSplitPath((prev) => prev.filter((_, i) => i !== idx))}>Close</Button>
              </div>
            ))}
             {splitPath.length <3&& <Home isSplit={true} addToSplit={handleAddToSplit} />} 
          </div>
        )

      case "floating":
     return (
  <div className="relative w-full h-[calc(100vh-40px)] bg-[#0a0a0a] overflow-hidden">
    
    {/* PDF Floating Windows */}
    {splitPath.map((e, idx) => (
      <Rnd
        key={`${e}-${idx}`}
        default={{
          x: 50 + idx * 40,   // Staggers windows so they don't block each other completely
          y: 50 + idx * 40,
          width: 500,
          height: 600,
        }}
        minWidth={300}
        minHeight={300}
        bounds="parent"       // Keeps the windows locked inside this container frame
        dragHandleClassName="drag-handle" // Dragging only triggers on the top header bar
        className="flex flex-col bg-[#111] border border-gray-800 rounded-lg shadow-2xl overflow-hidden z-10 hover:z-20 transition-shadow"
      >
        {/* Custom Window Header (The Drag Handle) */}
        <div className="drag-handle flex items-center justify-between bg-[#1a1a1a] px-3 py-2 cursor-move border-b border-gray-800 select-none">
          <span className="text-xs text-gray-400 font-medium truncate max-w-62.5">
            {e.split(/[\\/]/).pop()}
          </span>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6 text-gray-400 hover:text-red-500 hover:bg-transparent" 
            onClick={() => setSplitPath((prev) => prev.filter((_, i) => i !== idx))}
          >
            <X size={14} />
          </Button>
        </div>

        {/* Window Content Panel */}
        <div className="flex-1 w-full h-full overflow-hidden bg-black">
          <PDFpage path={e} />
        </div>
      </Rnd>
    ))}

    {/* File Manager Launcher Panel */}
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
        className="flex flex-col bg-[#111] border border-[#1f0a5c] rounded-lg shadow-2xl overflow-hidden z-0"
      >
        <div className="launcher-handle bg-[#160b3a] px-3 py-2 cursor-move text-xs font-bold text-indigo-300 border-b border-indigo-950 select-none">
          Add PDF to Workspace Panel
        </div>
        <div className="flex-1 overflow-auto bg-black">
          <Home isSplit={true} addToSplit={handleAddToSplit} />
        </div>
      </Rnd>
    )}
  </div>
);
      default:
        return (<div>Unknown split configuration</div>)
    }
  }

  return (
    <div className={`h-full w-full ${active ? "block" : "hidden"}`}>
      {handleSplits()}
    </div>
  )
});

// ─────────────────────────────────────────────────────────────────────────────

const Home = ({ isSplit = false, addToSplit }: { isSplit: boolean, addToSplit?: (path: string) => void }) => {
  const [files, setFiles] = useState<any[]>([]);
  const [currentSelectedId, setCurrentSelectedId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [tabs, setTabs] = useState<TabEntry[]>([]);
  
  // "HOME" represents the root view; otherwise it tracks numerical tab ids
  const [activeTab, setActiveTab] = useState<number | "HOME">("HOME");
  const [rowCount, setRowCount] = useState(1);

  const openInTabRef = useRef<((path: string, name: string, id?: number) => Promise<void>) | undefined>(undefined);

  const refreshFiles = useCallback(async () => {
    const data = await getAllPDF();
    setFiles(data);
    return data;
  }, []);

  const openInTab = useCallback(async (path: string, name: string, id?: number) => {
    // Generate an ID safe from zero length issues
    const newID = tabs.length > 0 ? tabs[tabs.length - 1].id + 1 : 1;
    
    // Explicitly pushing a fresh tab every time bypassing path matching checks
    setTabs(prev => [...prev, { id: newID, path, name, split: "none" }]);
    setActiveTab(newID);

    let currentId = id;
    if (!currentId) {
      const exists = await pdfExistOrNot(path);
      if (!exists) await createPDF(name, path, new Date().toISOString(),new Date().toISOString(),10);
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
    await scanNew();
  }, []);

  const closeTab = useCallback((e: React.MouseEvent, tabId: number) => {
    e.stopPropagation();
    setTabs(prev => {
      const filtered = prev.filter(t => t.id !== tabId);
      // Fallback to "HOME" view if the closed tab was currently focused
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

  const visibleFiles = useMemo(() => {
    let result = files.filter(f =>
      f.name.toLowerCase().includes(search.toLowerCase())
    );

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

  const selectedFile = useMemo(
    () => currentSelectedId != null ? files.find(f => f.id === currentSelectedId) ?? null : null,
    [files, currentSelectedId]
  );

  useEffect(() => {
    handleScan();
    refreshFiles();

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
  }, []);

  useEffect(() => {
    const unlisten = listen<string>("open-file", event => {
      const filePath = event.payload;
      const fileName = filePath.split(/[\\/]/).pop() || "External PDF";
      openInTabRef.current?.(filePath, fileName);
    });
    return () => { unlisten.then(f => f()); };
  }, []);

  const handleSplit = (split: string, name: string, path: string) => {
    const newID = tabs.length > 0 ? tabs[tabs.length - 1].id + 1 : 1;
    setTabs((prev) => [...prev, { id: newID, name, path, split }]);
    setActiveTab(newID);
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-black text-white overflow-hidden dark p-0 m-0">
{isSplit &&(<div>Select any pdf to open in split screen </div>)}

<Link to="/test">go to test</Link>
      {/* TAB BAR */}
      {!isSplit && (
        <div className="flex bg-[#111] border-b border-gray-800 h-10 items-center">
          {/* Base Library Tab */}
         

          {/* Dynamic Tabs */}
          {tabs.map(tab => (
            <div
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 h-full cursor-pointer border-r border-gray-800 text-sm max-w-50 ${activeTab === tab.id ? "bg-[#222] text-indigo-400" : "text-gray-400"}`}
            >
              <span className="truncate flex-1">{tab.name}</span>
              <X size={14} className="hover:text-red-500" onClick={e => closeTab(e, tab.id)} />
            </div>
          ))}

           <div
            onClick={() => setActiveTab("HOME")}
            className={`flex items-center gap-2 px-4 h-full cursor-pointer border-r border-gray-800 text-sm ${activeTab === "HOME" ? "bg-[#222] text-indigo-400" : "text-gray-400"}`}
          >
            {tabs.length>0?(<><Plus size={14} /></>):(<><Files size={14} /> Library</>)}
          </div>
        </div>
      )}
      

      {/* CONTENT AREA */}
      <div className="h-full p-8 flex flex-col transition-opacity relative">

        {/* LIBRARY VIEW */}
        <div className={`h-full p-8 transition-opacity ${activeTab === "HOME" ? "block" : "hidden"}`}>
          <div className="flex justify-between w-full">
            <div className="flex gap-5 my-5">
              <SearchBar setSearch={setSearch} total={visibleFiles.length} />

              <Select onValueChange={handleSorting}>
                <SelectTrigger className="w-full max-w-48">
                  <SelectValue placeholder="Sort by" className="text-white" />
                </SelectTrigger>
                <SelectContent className="bg-black text-white">
                  <SelectGroup>
                    <SelectLabel>Sort by</SelectLabel>
                    <SelectItem value="date_created">Date Created</SelectItem>
                    <SelectItem value="last_opened">Last Opened</SelectItem>
                    <SelectItem value="alphabetically">Alphabetically</SelectItem>
                    <SelectItem value="folder">By Folder</SelectItem>
                    <SelectItem value="size">Size</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>

              <Link className={buttonVariants({ variant: "outline", size: "icon" })} to="/settings">
                <SettingsIcon />
              </Link>
            </div>

            <Tooltip>
              <TooltipTrigger asChild>
                <ButtonGroup orientation="horizontal" aria-label="Columns" className="h-fit"> 
                  <Button variant="outline" size="icon" onClick={() => setRowCount(Math.max(1, rowCount - 1))}>
                    <MinusIcon />
                  </Button>
                  <Input className="w-10" disabled value={rowCount} />
                  <Button variant="outline" size="icon" onClick={() => setRowCount(rowCount + 1)}>
                    <PlusIcon />
                  </Button>
                </ButtonGroup>
              </TooltipTrigger>
              <TooltipContent>
                <p>Change rows count</p>
              </TooltipContent>
            </Tooltip>
          </div>

          <ResizablePanelGroup className="h-[calc(100%-80px)]" orientation="horizontal">
            <ResizablePanel defaultSize={70} className="h-full overflow-hidden mr-5">
              <ScrollArea className="h-full w-full">
                <div style={{ display: "grid", gridTemplateColumns: `repeat(${rowCount}, minmax(0, 1fr))`, gap: "4px" }}>
                  {visibleFiles.map(file => (
                    <FileRow
                      key={file.id ?? file.path}
                      file={file}
                      isSelected={file.id === currentSelectedId}
                      onSelect={() => setCurrentSelectedId(file.id ?? null)}
                      onDoubleClick={() => (isSplit && addToSplit) ? addToSplit(file.path) : openInTab(file.path, file.name, file.id)}
                      handleSplit={handleSplit}
                      isSplit={!isSplit}
                    />
                  ))}
                </div>
              </ScrollArea>
            </ResizablePanel>
            {!isSplit && (
              <>
                <ResizableHandle withHandle className="hidden lg:flex" />
                <ResizablePanel
                  defaultSize={30}
                  minSize={15}
                  collapsible
                  collapsedSize={0}
                  className="hidden lg:block h-full overflow-hidden"
                >
                  <PreviewPanel path={selectedFile?.path ?? null} />
                </ResizablePanel>
              </>
            )}
          </ResizablePanelGroup>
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