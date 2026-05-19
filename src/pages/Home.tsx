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

import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

// ─── Memoized file row ────────────────────────────────────────────────────────
// Prevents the entire list from re-rendering when only selection or search changes.
const FileRow = memo(({
  file,
  isSelected,
  onSelect,
  onDoubleClick,
}: {
  file: FileEntry;
  isSelected: boolean;
  onSelect: () => void;
  onDoubleClick: () => void;
}) => (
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
              <ContextMenuItem>Open vertical split</ContextMenuItem>
              <ContextMenuItem>Open horizontal split</ContextMenuItem>
              <ContextMenuItem>Open Floating</ContextMenuItem>
            </ContextMenuGroup>
          </ContextMenuSubContent>
        </ContextMenuSub>
      </ContextMenuGroup>
    </ContextMenuContent>
  </ContextMenu>
));

// ─── Memoized preview panel ───────────────────────────────────────────────────
// Prevents PDFView from re-rendering unless the selected path actually changes.
const PreviewPanel = memo(({ path }: { path: string | null }) => {
  if (!path) return null;
  return <PDFView path={path} />;
});

// ─── Memoized PDF tab ─────────────────────────────────────────────────────────
const PDFTab = memo(({ path, active }: { path: string; active: boolean }) => (
  <div className={`h-full w-full ${active ? "block" : "hidden"}`}>
    <PDFpage path={path} />
  </div>
));

// ─────────────────────────────────────────────────────────────────────────────

const Home = () => {
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [currentSelectedId, setCurrentSelectedId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [tabs, setTabs] = useState<{ path: string; name: string }[]>([]);
  const [activeTab, setActiveTab] = useState<string>("HOME");
const[rowCount,setRowCount] = useState(1);
  // ── Stable ref so the `listen` effect always calls the latest openInTab
  // without needing to be re-registered on every render.
const openInTabRef = useRef<((path: string, name: string, id?: number) => Promise<void>) | undefined>(undefined);
  const refreshFiles = useCallback(async () => {
    const data = await getAllPDF();
    setFiles(data);
    return data;
  }, []);

  // ── openInTab is stable (useCallback) and also stored in a ref so it can be
  // used safely inside the long-lived `listen` callback.
  const openInTab = useCallback(async (path: string, name: string, id?: number) => {
    setTabs(prev => prev.find(t => t.path === path) ? prev : [...prev, { path, name }]);
    setActiveTab(path);

    let currentId = id;

    if (!currentId) {
      const exists = await pdfExistOrNot(path);
      if (!exists) await createPDF(name, path, new Date().toISOString());
      // Single getAllPDF call instead of the original three
      const data = await refreshFiles();
      currentId = data.find(f => f.path === path)?.id;
    }

    if (currentId) {
      await changeLastViewed(currentId);
      refreshFiles();
    }
  }, [refreshFiles]);

  // Keep ref in sync so the stale-closure problem in `listen` is gone
  openInTabRef.current = openInTab;

  const handleScan = useCallback(async () => {
    await scanNew();
  }, []);

  const closeTab = useCallback((e: React.MouseEvent, path: string) => {
    e.stopPropagation();
    setTabs(prev => prev.filter(t => t.path !== path));
    setActiveTab(prev => prev === path ? "HOME" : prev);
  }, []);

  // ── Sort state kept separately so we never mutate `files` in place
  const [sortKey, setSortKey] = useState<string>("");

  const handleSorting = useCallback((key: string) => {
    setSortKey(key);
  }, []);

  // ── Derive the visible list with useMemo — avoids re-sorting on unrelated
  // state changes (e.g. tab switch, currentSelectedId change).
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

  // ── Derive the selected file by id, not index — survives sort/filter changes
  const selectedFile = useMemo(
    () => currentSelectedId != null ? files.find(f => f.id === currentSelectedId) ?? null : null,
    [files, currentSelectedId]
  );

  // ── Initialization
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // intentionally empty — runs once on mount

  // ── File-open event listener — uses ref so it never needs to be re-registered
  useEffect(() => {
    const unlisten = listen<string>("open-file", event => {
      const filePath = event.payload;
      const fileName = filePath.split(/[\\/]/).pop() || "External PDF";
      openInTabRef.current?.(filePath, fileName);
    });
    return () => { unlisten.then(f => f()); };
  }, []); // empty deps — stable via ref

  return (
    <div className="flex flex-col h-screen w-screen bg-black text-white overflow-hidden dark">

      {/* TAB BAR */}
      <div className="flex bg-[#111] border-b border-gray-800 h-10 items-center">
        {tabs.map(tab => (
          <div
            key={tab.path}
            onClick={() => setActiveTab(tab.path)}
            className={`flex items-center gap-2 px-4 h-full cursor-pointer border-r border-gray-800 text-sm max-w-50 ${activeTab === tab.path ? "bg-[#222] text-indigo-400" : "text-gray-400"}`}
          >
            <span className="truncate flex-1">{tab.name}</span>
            <X size={14} className="hover:text-red-500" onClick={e => closeTab(e, tab.path)} />
          </div>
        ))}

        <div
          onClick={() => setActiveTab("HOME")}
          className={`flex items-center gap-2 px-4 h-full cursor-pointer border-r border-gray-800 text-sm ${activeTab === "HOME" ? "bg-[#222] text-indigo-400" : "text-gray-400"}`}
        >
          {tabs.length > 0 ? <Plus size={14} /> : <><Files size={14} /> Library</>}
        </div>
      </div>

      {/* CONTENT AREA */}
      <div className="h-full p-8 flex flex-col transition-opacity">

        {/* LIBRARY VIEW */}
        <div className={`h-full p-8 transition-opacity ${activeTab === "HOME" ? "block" : "hidden"}`}>

          <div className=" flex justify-between w-full ">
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



 <Tooltip >
      <TooltipTrigger asChild>
                 <ButtonGroup
      orientation="horizontal"
      aria-label="Columns"
      className="h-fit"
    > <Button variant="outline" size="icon"  onClick={()=>setRowCount(rowCount-1)}>
        <MinusIcon />
      </Button>
        <Input className="w-10" disabled value={rowCount} />
      <Button variant="outline" size="icon" onClick={()=>setRowCount(rowCount+1)}>
        <PlusIcon />
      </Button>
    
     
    </ButtonGroup>
    
    </TooltipTrigger>
    
    
    <TooltipContent>
        <p>Change rows count</p>
      </TooltipContent>
      
      </Tooltip>
          </div>

        <ResizablePanelGroup 
  className="h-[calc(100%-80px)]" 
  orientation="horizontal"
>
  <ResizablePanel defaultSize={70}   className="h-full overflow-hidden mr-5">
    <ScrollArea className="h-full w-full ">
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${rowCount}, minmax(0, 1fr))`, gap: "4px" }}>
        {visibleFiles.map(file => (
          <FileRow
            key={file.id ?? file.path}
            file={file}
            isSelected={file.id === currentSelectedId}
            onSelect={() => setCurrentSelectedId(file.id ?? null)}
            onDoubleClick={() => openInTab(file.path, file.name, file.id)}
          />
        ))}
      </div>
    </ScrollArea>
  </ResizablePanel>

  <ResizableHandle withHandle />

  <ResizablePanel defaultSize={30}  className="h-full overflow-hidden">
    <PreviewPanel path={selectedFile?.path ?? null} />
  </ResizablePanel>
</ResizablePanelGroup>
        </div>

        {/* PDF TABS */}
        {tabs.map(tab => (
          <PDFTab key={tab.path} path={tab.path} active={activeTab === tab.path} />
        ))}
      </div>
    </div>
  );
};

export default Home;