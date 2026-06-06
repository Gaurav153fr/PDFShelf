import { useEffect, useState } from 'react';
import { getScanFolders, addScanFolder, removeScanFolder, clearDatabase } from '../db/database';
import { buttonVariants } from '@/components/ui/button';
import { Link } from 'react-router-dom';

const Setting = () => {
  const [folders, setFolders] = useState<ScanFolder[]>([]);
  const [newFolderPath, setNewFolderPath] = useState('');
  const [loading, setLoading] = useState(true);
  const [lowMemory, setLowMemory] = useState(() => {
    return localStorage.getItem('pdf-shelf-low-memory') !== 'false';
  });

  const loadFolders = async () => {
    setLoading(true);
    try {
      const dbFolders = await getScanFolders();
      setFolders(dbFolders);
    } catch (err) {
      console.error("Failed to load folders:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFolders();
  }, []);

  const handleAddFolder = async () => {
    if (!newFolderPath.trim()) return;
    await addScanFolder(newFolderPath.trim(), 1);
    setNewFolderPath('');
    await loadFolders();
  };

  const handleToggleFolder = async (folder: ScanFolder) => {
    await addScanFolder(folder.path, folder.allowed === 1 ? 0 : 1);
    await loadFolders();
  };

  const handleRemoveFolder = async (id: number) => {
    await removeScanFolder(id);
    await loadFolders();
  };

  const handleClearDB = async () => {
    if (window.confirm("Are you sure you want to clear the entire database? This will remove all files, tags, and settings. This cannot be undone.")) {
      await clearDatabase();
      alert("Database cleared successfully. You may need to restart the app.");
      await loadFolders();
    }
  };

  const handleLowMemoryToggle = () => {
    const next = !lowMemory;
    setLowMemory(next);
    localStorage.setItem('pdf-shelf-low-memory', String(next));
  };

  if (loading) return <div className="p-4 text-white">Loading settings...</div>;

  return (
    <div className="p-8 space-y-8 bg-[#0a0a0c] min-h-screen text-white">
      <div>
        <Link to="/" className={buttonVariants({ variant: "secondary" })}>← Back</Link>
      </div>

      <div className="max-w-2xl space-y-6">
        <div>
          <h2 className="text-xl font-bold mb-4">Scan Folders</h2>
          <p className="text-sm text-neutral-400 mb-4">Only files in allowed folders will be scanned. Blocked folders will be skipped.</p>
          
          <div className="space-y-3 mb-4">
            {folders.length === 0 && (
              <div className="text-sm text-neutral-500 italic">No folders configured.</div>
            )}
            {folders.map(f => (
              <div key={f.id} className="flex items-center gap-3 p-3 bg-[#1a1a1f] rounded-lg border border-white/10">
                <div className="flex-1 truncate font-mono text-xs">{f.path}</div>
                <button
                  onClick={() => handleToggleFolder(f)}
                  className={`px-3 py-1 rounded text-xs font-medium ${f.allowed === 1 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}
                >
                  {f.allowed === 1 ? 'Allowed' : 'Blocked'}
                </button>
                <button
                  onClick={() => handleRemoveFolder(f.id)}
                  className="p-1 text-neutral-500 hover:text-red-400"
                  title="Remove"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 4l8 8m0-8l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
                </button>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={newFolderPath}
              onChange={(e) => setNewFolderPath(e.target.value)}
              placeholder="e.g. D:\projects\pdf\samples"
              className="flex-1 bg-[#1a1a1f] text-white p-2 text-sm rounded border border-white/10 focus:outline-none focus:border-indigo-500"
              onKeyDown={(e) => e.key === 'Enter' && handleAddFolder()}
            />
            <button onClick={handleAddFolder} className={buttonVariants({ variant: "default" })}>
              Add Folder
            </button>
          </div>
        </div>

        <hr className="border-white/10" />

        {/* Performance */}
        <div>
          <h2 className="text-xl font-bold mb-4">Performance</h2>
          <div className="p-4 bg-[#1a1a1f] rounded-lg border border-white/10 flex justify-between items-center">
            <div>
              <div className="font-medium text-sm">Low Memory Mode</div>
              <div className="text-xs text-neutral-500 mt-0.5">
                {lowMemory
                  ? "Only the active space stays loaded. Inactive spaces are unloaded to save RAM."
                  : "All spaces stay loaded in memory for instant switching (uses more RAM)."}
              </div>
            </div>
            <button
              onClick={handleLowMemoryToggle}
              className="relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0 cursor-pointer"
              style={{
                background: lowMemory ? 'rgba(99,102,241,0.8)' : 'rgba(255,255,255,0.15)',
              }}
            >
              <div
                className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200"
                style={{
                  transform: lowMemory ? 'translateX(22px)' : 'translateX(2px)',
                }}
              />
            </button>
          </div>
        </div>

        <hr className="border-white/10" />

        <div>
          <h2 className="text-xl font-bold mb-4 text-red-500">Danger Zone</h2>
          <div className="p-4 border border-red-500/30 bg-red-500/5 rounded-lg flex justify-between items-center">
            <div>
              <div className="font-medium text-red-400">Clear Database</div>
              <div className="text-xs text-neutral-500">Deletes all indexed PDFs, tags, and settings.</div>
            </div>
            <button onClick={handleClearDB} className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white font-medium text-sm rounded transition-colors">
              Clear DB
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Setting;