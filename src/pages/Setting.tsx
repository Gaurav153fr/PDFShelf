import { useEffect, useState } from 'react';
import { getScanFolders, addScanFolder, removeScanFolder, clearDatabase, triggerAsyncScan, getSettings, updateSetting } from '../db/database';
import { buttonVariants } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { open } from '@tauri-apps/plugin-dialog';
import { 
  Folder, 
  Palette, 
  Trash2, 
  Settings, 
  Sparkles, 
  Check, 
  Sliders, 
  Type, 
  Image as ImageIcon, 
  RotateCcw,
  Sun,
  Moon
} from 'lucide-react';
import { 
  PRESET_THEMES, 
  DEFAULT_CUSTOM_THEME, 
  applyTheme, 
  type ThemeConfig 
} from '../utils/theme';

const Setting = () => {
  const [activeTab, setActiveTab] = useState<'general' | 'appearance'>('general');
  const [folders, setFolders] = useState<ScanFolder[]>([]);
  const [loading, setLoading] = useState(true);
  const [experimentalFileTypes, setExperimentalFileTypes] = useState(false);
  
  // Low memory state
  const [lowMemory, setLowMemory] = useState(() => {
    return localStorage.getItem('pdf-shelf-low-memory') !== 'false';
  });

  // Themes state
  const [activeThemeId, setActiveThemeId] = useState(() => {
    return localStorage.getItem('pdf-shelf-active-theme') || 'custom';
  });

  const [customTheme, setCustomTheme] = useState<ThemeConfig>(() => {
    try {
      const saved = localStorage.getItem('pdf-shelf-custom-theme');
      return saved ? JSON.parse(saved) : DEFAULT_CUSTOM_THEME;
    } catch {
      return DEFAULT_CUSTOM_THEME;
    }
  });

  const loadFolders = async () => {
    setLoading(true);
    try {
      const dbFolders = await getScanFolders();
      setFolders(dbFolders);
      const settings = await getSettings();
      setExperimentalFileTypes(settings['experimental_file_types'] === 'true');
    } catch (err) {
      console.error("Failed to load folders:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFolders();
  }, []);

  const handleBrowseFolder = async () => {
    const selected = await open({
      directory: true,
      multiple: false,
      title: "Select Scan Folder"
    });
    
    if (selected && typeof selected === 'string') {
      await addScanFolder(selected, 1);
      await loadFolders();
      triggerAsyncScan().then(() => {
          window.dispatchEvent(new Event('files-updated'));
      });
    }
  };

  const handleToggleFolder = async (folder: ScanFolder) => {
    await addScanFolder(folder.path, folder.allowed === 1 ? 0 : 1);
    await loadFolders();
    triggerAsyncScan().then(() => {
        window.dispatchEvent(new Event('files-updated'));
    });
  };

  const handleRemoveFolder = async (id: number) => {
    await removeScanFolder(id);
    await loadFolders();
    window.dispatchEvent(new Event('files-updated'));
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

  // Theme handlers
  const handleSelectPreset = (themeId: string) => {
    setActiveThemeId(themeId);
    localStorage.setItem('pdf-shelf-active-theme', themeId);
    const preset = PRESET_THEMES.find(t => t.id === themeId);
    if (preset) {
      applyTheme(preset);
    }
  };

  const handleSelectCustom = () => {
    setActiveThemeId('custom');
    localStorage.setItem('pdf-shelf-active-theme', 'custom');
    applyTheme(customTheme);
  };

  const updateCustomThemeField = (field: keyof ThemeConfig, value: any) => {
    let baseTheme = customTheme;
    if (activeThemeId !== 'custom') {
      const activePreset = PRESET_THEMES.find(t => t.id === activeThemeId);
      if (activePreset) {
        baseTheme = { ...activePreset, id: 'custom', name: 'My Custom Theme' };
      }
    }

    const nextTheme = { ...baseTheme, [field]: value };
    setCustomTheme(nextTheme);
    localStorage.setItem('pdf-shelf-custom-theme', JSON.stringify(nextTheme));
    
    // Auto-switch active theme to custom when making visual adjustments
    setActiveThemeId('custom');
    localStorage.setItem('pdf-shelf-active-theme', 'custom');
    applyTheme(nextTheme);
  };

  const handleResetCustom = () => {
    if (window.confirm("Are you sure you want to reset your custom theme to default?")) {
      setCustomTheme(DEFAULT_CUSTOM_THEME);
      localStorage.setItem('pdf-shelf-custom-theme', JSON.stringify(DEFAULT_CUSTOM_THEME));
      setActiveThemeId('custom');
      localStorage.setItem('pdf-shelf-active-theme', 'custom');
      applyTheme(DEFAULT_CUSTOM_THEME);
    }
  };

  if (loading) return <div className="p-4 text-foreground bg-background min-h-screen flex items-center justify-center font-mono">Loading settings...</div>;

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground transition-all duration-300">
      {/* Top Header */}
      <header className="flex items-center justify-between px-8 py-4 border-b border-white/10 z-20 bg-card/40 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Settings className="w-5 h-5 text-primary" />
          <h1 className="text-lg font-bold tracking-wider uppercase">Settings</h1>
        </div>
        <Link to="/test" className={`${buttonVariants({ variant: "secondary" })} cursor-pointer`}>
          ← Close
        </Link>
      </header>

      {/* Main split layout */}
      <div className="flex-1 flex min-h-0 relative z-10">
        
        {/* Sidebar tabs */}
        <aside className="w-64 border-r border-white/10 p-6 flex flex-col gap-2 bg-card/20 shrink-0">
          <button
            onClick={() => setActiveTab('general')}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all text-left cursor-pointer ${
              activeTab === 'general'
                ? 'bg-primary text-primary-foreground font-bold shadow-md shadow-primary/20'
                : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
            }`}
          >
            <Folder className="w-4 h-4" />
            General & Library
          </button>
          <button
            onClick={() => setActiveTab('appearance')}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all text-left cursor-pointer ${
              activeTab === 'appearance'
                ? 'bg-primary text-primary-foreground font-bold shadow-md shadow-primary/20'
                : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
            }`}
          >
            <Palette className="w-4 h-4" />
            Appearance & Themes
          </button>
        </aside>

        {/* Content body */}
        <main className="flex-1 overflow-y-auto p-8 max-w-4xl">
          {activeTab === 'general' ? (
            <div className="space-y-8 animate-in fade-in duration-200">
              
              {/* Scan folders */}
              <section className="space-y-4">
                <div className="flex items-center gap-2 border-b border-white/5 pb-2">
                  <Folder className="w-5 h-5 text-primary" />
                  <h2 className="text-lg font-bold">Scan Folders</h2>
                </div>
                <p className="text-xs text-muted-foreground">
                  Only PDF files in allowed folders will be scanned into your document library.
                </p>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                  {folders.length === 0 && (
                    <div className="text-xs text-muted-foreground/50 italic py-2">No folders configured. Add one below.</div>
                  )}
                  {folders.map(f => (
                    <div key={f.id} className="flex items-center gap-3 p-3 bg-card rounded-lg border border-white/10">
                      <div className="flex-1 truncate font-mono text-xs text-foreground">{f.path}</div>
                      <button
                        onClick={() => handleToggleFolder(f)}
                        className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer transition-all ${
                          f.allowed === 1 
                            ? 'bg-green-500/10 text-green-400 border border-green-500/20' 
                            : 'bg-red-500/10 text-red-400 border border-red-500/20'
                        }`}
                      >
                        {f.allowed === 1 ? 'Allowed' : 'Blocked'}
                      </button>
                      <button
                        onClick={() => handleRemoveFolder(f.id)}
                        className="p-1.5 text-muted-foreground hover:text-red-400 cursor-pointer rounded hover:bg-white/5 transition-all"
                        title="Remove Folder"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 pt-2">
                  <button 
                    onClick={handleBrowseFolder} 
                    className={`${buttonVariants({ variant: "default" })} px-4 py-2 cursor-pointer text-xs font-semibold`}
                  >
                    Browse for Folder...
                  </button>
                </div>
              </section>

              {/* Performance / Low Memory */}
              <section className="space-y-4">
                <div className="flex items-center gap-2 border-b border-white/5 pb-2">
                  <Sliders className="w-5 h-5 text-primary" />
                  <h2 className="text-lg font-bold">Performance & Experimental</h2>
                </div>
                
                <div className="p-4 bg-card rounded-lg border border-white/10 flex justify-between items-center">
                  <div className="space-y-0.5">
                    <div className="font-semibold text-sm">Low Memory Mode</div>
                    <div className="text-xs text-muted-foreground max-w-lg">
                      {lowMemory
                        ? "Only the active space is rendered in the DOM. Inactive spaces are fully unloaded to optimize RAM."
                        : "All spaces remain active in the background for instant switching (uses more RAM)."}
                    </div>
                  </div>
                  <button
                    onClick={handleLowMemoryToggle}
                    className="relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0 cursor-pointer"
                    style={{
                      background: lowMemory ? 'var(--primary)' : 'rgba(255,255,255,0.1)',
                    }}
                  >
                    <div
                      className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-200"
                      style={{
                        transform: lowMemory ? 'translateX(22px)' : 'translateX(2px)',
                      }}
                    />
                  </button>
                </div>

                <div className="p-4 bg-card rounded-lg border border-white/10 flex justify-between items-center mt-2">
                  <div className="space-y-0.5">
                    <div className="font-semibold text-sm">Index Non-PDF Files (Experimental)</div>
                    <div className="text-xs text-muted-foreground max-w-lg">
                      Enable indexing of .epub, .html, .md, .txt files. Keep disabled for best performance.
                    </div>
                  </div>
                  <button
                    onClick={async () => {
                      const next = !experimentalFileTypes;
                      setExperimentalFileTypes(next);
                      await updateSetting('experimental_file_types', String(next));
                    }}
                    className="relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0 cursor-pointer"
                    style={{
                      background: experimentalFileTypes ? 'var(--primary)' : 'rgba(255,255,255,0.1)',
                    }}
                  >
                    <div
                      className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-200"
                      style={{
                        transform: experimentalFileTypes ? 'translateX(22px)' : 'translateX(2px)',
                      }}
                    />
                  </button>
                </div>
              </section>

              {/* Danger Zone */}
              <section className="space-y-4 pt-4 border-t border-white/10">
                <div className="flex items-center gap-2">
                  <Trash2 className="w-5 h-5 text-red-500" />
                  <h2 className="text-lg font-bold text-red-500">Danger Zone</h2>
                </div>
                <div className="p-4 border border-red-500/20 bg-red-500/5 rounded-lg flex justify-between items-center">
                  <div className="space-y-0.5">
                    <div className="font-semibold text-red-400 text-sm">Reset & Clear Database</div>
                    <div className="text-xs text-muted-foreground">Deletes all indexed PDFs, tags, and workspace settings. This is permanent.</div>
                  </div>
                  <button 
                    onClick={handleClearDB} 
                    className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
                  >
                    Clear Database
                  </button>
                </div>
              </section>

            </div>
          ) : (
            <div className="space-y-8 animate-in fade-in duration-200">
              
              {/* Preset Themes Grid */}
              <section className="space-y-4">
                <div className="flex items-center justify-between border-b border-white/5 pb-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-primary" />
                    <h2 className="text-lg font-bold">Preset Themes</h2>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {/* Preset Cards */}
                  {PRESET_THEMES.map(theme => (
                    <button
                      key={theme.id}
                      onClick={() => handleSelectPreset(theme.id)}
                      className={`relative p-4 rounded-xl border text-left flex flex-col gap-3 transition-all group cursor-pointer ${
                        activeThemeId === theme.id
                          ? 'border-primary bg-card/80 shadow-md shadow-primary/10'
                          : 'border-white/10 bg-card/20 hover:bg-card/40 hover:border-white/20'
                      }`}
                      style={{ fontFamily: theme.fontFamily }}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-bold" style={{ color: theme.text }}>
                          {theme.name}
                        </span>
                        {activeThemeId === theme.id && (
                          <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center text-primary-foreground shadow-sm animate-scale">
                            <Check className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </div>

                      {/* Small visual preview block */}
                      <div 
                        className="h-10 rounded-lg flex items-center justify-around px-2 border border-white/5 pointer-events-none"
                        style={{ background: theme.bg }}
                      >
                        <div className="w-3 h-3 rounded-full" style={{ background: theme.accent }} />
                        <div className="w-12 h-1.5 rounded-full" style={{ background: theme.textMuted }} />
                        <div className="w-3 h-3 rounded" style={{ border: `1px solid ${theme.border}` }} />
                      </div>
                    </button>
                  ))}

                  {/* Custom Theme Card */}
                  <button
                    onClick={handleSelectCustom}
                    className={`relative p-4 rounded-xl border text-left flex flex-col gap-3 transition-all group cursor-pointer ${
                      activeThemeId === 'custom'
                        ? 'border-primary bg-card/80 shadow-md shadow-primary/10'
                        : 'border-white/10 bg-card/20 hover:bg-card/40 hover:border-white/20'
                    }`}
                    style={{ fontFamily: customTheme.fontFamily }}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs font-bold" style={{ color: customTheme.text }}>
                        {customTheme.name}
                      </span>
                      {activeThemeId === 'custom' && (
                        <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center text-primary-foreground shadow-sm">
                          <Check className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>

                    {/* Custom Preview */}
                    <div 
                      className="h-10 rounded-lg flex items-center justify-around px-2 border border-white/5 pointer-events-none"
                      style={{ background: customTheme.bg }}
                    >
                      <div className="w-3 h-3 rounded-full" style={{ background: customTheme.accent }} />
                      <div className="w-12 h-1.5 rounded-full" style={{ background: customTheme.textMuted }} />
                      <div className="w-3 h-3 rounded" style={{ border: `1px solid ${customTheme.border}` }} />
                    </div>
                  </button>
                </div>
              </section>

              {/* Theme customizer workspace */}
              <section className="space-y-6 pt-4 border-t border-white/10">
                <div className="flex items-center justify-between pb-2">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-primary" />
                    <h2 className="text-lg font-bold">Customize Theme</h2>
                  </div>
                  <button
                    onClick={handleResetCustom}
                    className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-white/5 px-2.5 py-1.5 rounded-md cursor-pointer transition-all border border-dashed border-white/10"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Custom Theme
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-card/20 p-6 rounded-xl border border-white/10">
                  
                  {/* Left Column: Visual Editor Controls */}
                  <div className="space-y-5">
                    
                    {/* General Settings */}
                    <div className="space-y-3">
                      <h3 className="text-xs uppercase font-bold tracking-wider text-muted-foreground border-b border-white/5 pb-1">Mode & Basics</h3>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold">Theme Mode</span>
                        <div className="flex bg-card rounded-lg p-0.5 border border-white/10">
                          <button
                            onClick={() => updateCustomThemeField('isDark', false)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs cursor-pointer transition-all font-medium ${
                              !customTheme.isDark ? 'bg-primary text-primary-foreground font-bold shadow' : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            <Sun className="w-3.5 h-3.5" /> Light
                          </button>
                          <button
                            onClick={() => updateCustomThemeField('isDark', true)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs cursor-pointer transition-all font-medium ${
                              customTheme.isDark ? 'bg-primary text-primary-foreground font-bold shadow' : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            <Moon className="w-3.5 h-3.5" /> Dark
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-xs font-semibold">Custom Theme Name</span>
                        <input
                          type="text"
                          value={customTheme.name}
                          onChange={(e) => updateCustomThemeField('name', e.target.value)}
                          className="w-full bg-card border border-white/10 text-foreground rounded-lg p-2 text-xs focus:outline-none focus:border-primary"
                        />
                      </div>
                    </div>

                    {/* Theme Colors */}
                    <div className="space-y-3">
                      <h3 className="text-xs uppercase font-bold tracking-wider text-muted-foreground border-b border-white/5 pb-1">Color Palette</h3>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <span className="text-[10px] font-semibold text-muted-foreground">Background</span>
                          <div className="flex gap-2">
                            <input
                              type="color"
                              value={customTheme.bg}
                              onChange={(e) => updateCustomThemeField('bg', e.target.value)}
                              className="w-8 h-8 rounded border border-white/15 cursor-pointer bg-transparent"
                            />
                            <input
                              type="text"
                              value={customTheme.bg}
                              onChange={(e) => updateCustomThemeField('bg', e.target.value)}
                              className="flex-1 bg-card border border-white/10 text-foreground text-xs p-1 rounded font-mono text-center"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] font-semibold text-muted-foreground">Cards / Sidebars</span>
                          <div className="flex gap-2">
                            <input
                              type="color"
                              value={customTheme.bgSecondary}
                              onChange={(e) => updateCustomThemeField('bgSecondary', e.target.value)}
                              className="w-8 h-8 rounded border border-white/15 cursor-pointer bg-transparent"
                            />
                            <input
                              type="text"
                              value={customTheme.bgSecondary}
                              onChange={(e) => updateCustomThemeField('bgSecondary', e.target.value)}
                              className="flex-1 bg-card border border-white/10 text-foreground text-xs p-1 rounded font-mono text-center"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] font-semibold text-muted-foreground">Primary Accent</span>
                          <div className="flex gap-2">
                            <input
                              type="color"
                              value={customTheme.accent}
                              onChange={(e) => updateCustomThemeField('accent', e.target.value)}
                              className="w-8 h-8 rounded border border-white/15 cursor-pointer bg-transparent"
                            />
                            <input
                              type="text"
                              value={customTheme.accent}
                              onChange={(e) => updateCustomThemeField('accent', e.target.value)}
                              className="flex-1 bg-card border border-white/10 text-foreground text-xs p-1 rounded font-mono text-center"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] font-semibold text-muted-foreground">Borders</span>
                          <div className="flex gap-2">
                            <input
                              type="color"
                              value={customTheme.border}
                              onChange={(e) => updateCustomThemeField('border', e.target.value)}
                              className="w-8 h-8 rounded border border-white/15 cursor-pointer bg-transparent"
                            />
                            <input
                              type="text"
                              value={customTheme.border}
                              onChange={(e) => updateCustomThemeField('border', e.target.value)}
                              className="flex-1 bg-card border border-white/10 text-foreground text-xs p-1 rounded font-mono text-center"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] font-semibold text-muted-foreground">Text Color</span>
                          <div className="flex gap-2">
                            <input
                              type="color"
                              value={customTheme.text}
                              onChange={(e) => updateCustomThemeField('text', e.target.value)}
                              className="w-8 h-8 rounded border border-white/15 cursor-pointer bg-transparent"
                            />
                            <input
                              type="text"
                              value={customTheme.text}
                              onChange={(e) => updateCustomThemeField('text', e.target.value)}
                              className="flex-1 bg-card border border-white/10 text-foreground text-xs p-1 rounded font-mono text-center"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] font-semibold text-muted-foreground">Muted Text</span>
                          <div className="flex gap-2">
                            <input
                              type="color"
                              value={customTheme.textMuted}
                              onChange={(e) => updateCustomThemeField('textMuted', e.target.value)}
                              className="w-8 h-8 rounded border border-white/15 cursor-pointer bg-transparent"
                            />
                            <input
                              type="text"
                              value={customTheme.textMuted}
                              onChange={(e) => updateCustomThemeField('textMuted', e.target.value)}
                              className="flex-1 bg-card border border-white/10 text-foreground text-xs p-1 rounded font-mono text-center"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Layout Adjustments */}
                    <div className="space-y-3">
                      <h3 className="text-xs uppercase font-bold tracking-wider text-muted-foreground border-b border-white/5 pb-1">Layout & Radii</h3>
                      
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span>Corner Roundness (Border Radius)</span>
                          <span className="font-mono text-primary">{customTheme.radius}</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="28"
                          step="1"
                          value={parseInt(customTheme.radius) || 0}
                          onChange={(e) => updateCustomThemeField('radius', `${e.target.value}px`)}
                          className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span>Accent Glow Strength</span>
                          <span className="font-mono text-primary">{customTheme.glowStrength}</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="5"
                          step="1"
                          value={customTheme.glowStrength}
                          onChange={(e) => {
                            const strength = parseInt(e.target.value);
                            updateCustomThemeField('glowStrength', strength);
                            // Adjust accent glow color helper opacity dynamically
                            const hex = customTheme.accent.startsWith('#') ? customTheme.accent : '#6366f1';
                            // Parse hex to rgb
                            const r = parseInt(hex.slice(1, 3), 16) || 99;
                            const g = parseInt(hex.slice(3, 5), 16) || 102;
                            const b = parseInt(hex.slice(5, 7), 16) || 241;
                            const opacity = Math.min(strength * 0.15 + 0.1, 0.9);
                            updateCustomThemeField('accentGlow', `rgba(${r}, ${g}, ${b}, ${opacity})`);
                          }}
                          className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                        />
                      </div>
                    </div>

                  </div>

                  {/* Right Column: Typography, Patterns & Background Image */}
                  <div className="space-y-5">
                    
                    {/* Typography section */}
                    <div className="space-y-3">
                      <h3 className="text-xs uppercase font-bold tracking-wider text-muted-foreground border-b border-white/5 pb-1">
                        <div className="flex items-center gap-1"><Type className="w-3.5 h-3.5" /> Typography</div>
                      </h3>

                      <div className="space-y-1.5">
                        <span className="text-xs font-semibold">Font Family Preset</span>
                        <select
                          value={customTheme.fontFamily}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateCustomThemeField('fontFamily', val);
                            
                            // Dynamically load Google Font links for presets
                            if (val.includes('Inter')) {
                              updateCustomThemeField('fontLink', 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
                            } else if (val.includes('Comfortaa')) {
                              updateCustomThemeField('fontLink', 'https://fonts.googleapis.com/css2?family=Comfortaa:wght@400;700&family=Playpen+Sans:wght@400;700&display=swap');
                            } else if (val.includes('Roboto')) {
                              updateCustomThemeField('fontLink', 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap');
                            } else if (val.includes('System')) {
                              updateCustomThemeField('fontLink', '');
                            }
                          }}
                          className="w-full bg-card border border-white/10 text-foreground text-xs p-2.5 rounded-lg focus:outline-none focus:border-primary"
                        >
                          <option value="'JetBrains Mono Variable', monospace">JetBrains Mono (Original)</option>
                          <option value="'Inter', sans-serif">Inter (Modern Sans)</option>
                          <option value="'Comfortaa', 'Playpen Sans', cursive">Comfortaa Cursy Cute (Pink Vibe)</option>
                          <option value="'Roboto', sans-serif">Roboto (Material UI Standard)</option>
                          <option value="system-ui, -apple-system, sans-serif">System Sans-Serif</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-xs font-semibold">Custom Google Font Link (Optional)</span>
                        <input
                          type="text"
                          value={customTheme.fontLink || ''}
                          onChange={(e) => updateCustomThemeField('fontLink', e.target.value)}
                          placeholder="e.g. https://fonts.googleapis.com/css2?family=Pacifico&display=swap"
                          className="w-full bg-card border border-white/10 text-foreground rounded-lg p-2 text-xs focus:outline-none focus:border-primary"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-xs font-semibold">Custom Font Family Override</span>
                        <input
                          type="text"
                          value={customTheme.fontFamily}
                          onChange={(e) => updateCustomThemeField('fontFamily', e.target.value)}
                          placeholder="e.g. 'Pacifico', cursive"
                          className="w-full bg-card border border-white/10 text-foreground rounded-lg p-2 text-xs focus:outline-none focus:border-primary"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-xs font-semibold">Font Size</span>
                        <select
                          value={customTheme.fontSize}
                          onChange={(e) => updateCustomThemeField('fontSize', e.target.value)}
                          className="w-full bg-card border border-white/10 text-foreground text-xs p-2.5 rounded-lg focus:outline-none focus:border-primary"
                        >
                          <option value="12px">12px (Compact)</option>
                          <option value="13px">13px</option>
                          <option value="14px">14px (Standard)</option>
                          <option value="15px">15px</option>
                          <option value="16px">16px (Readable)</option>
                          <option value="18px">18px (Accessible)</option>
                        </select>
                      </div>
                    </div>

                    {/* Background patterns & animations */}
                    <div className="space-y-3">
                      <h3 className="text-xs uppercase font-bold tracking-wider text-muted-foreground border-b border-white/5 pb-1">
                        <div className="flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> Canvas & Pattern Overlays</div>
                      </h3>

                      <div className="space-y-1.5">
                        <span className="text-xs font-semibold">Grid / Pattern Overlay</span>
                        <select
                          value={customTheme.pattern}
                          onChange={(e) => updateCustomThemeField('pattern', e.target.value)}
                          className="w-full bg-card border border-white/10 text-foreground text-xs p-2.5 rounded-lg focus:outline-none focus:border-primary"
                        >
                          <option value="none">None (Plain Color)</option>
                          <option value="grid">Clean Grid</option>
                          <option value="dots">Dotted Matrix</option>
                          <option value="stripes">Linear Stripes</option>
                          <option value="neon-grid">Neon Cyber Grid</option>
                          <option value="gradient-glow">Aurora Shimmer Gradient</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-xs font-semibold flex items-center gap-1.5"><ImageIcon className="w-3.5 h-3.5" /> Background Image URL (Optional)</span>
                        <input
                          type="text"
                          value={customTheme.bgImage || ''}
                          onChange={(e) => updateCustomThemeField('bgImage', e.target.value)}
                          placeholder="e.g. https://images.unsplash.com/photo-... or local path"
                          className="w-full bg-card border border-white/10 text-foreground rounded-lg p-2 text-xs focus:outline-none focus:border-primary"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4 items-center">
                        <div className="space-y-1">
                          <span className="text-[10px] font-semibold text-muted-foreground">Pattern / Image Opacity</span>
                          <input
                            type="range"
                            min="10"
                            max="100"
                            step="5"
                            value={((customTheme.bgOpacity ?? 0.4) * 100)}
                            onChange={(e) => updateCustomThemeField('bgOpacity', parseFloat(e.target.value) / 100)}
                            className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                          />
                        </div>

                        <div className="flex flex-col gap-1 items-start justify-center pt-2">
                          <span className="text-[10px] font-semibold text-muted-foreground">Animations</span>
                          <label className="flex items-center gap-2 cursor-pointer mt-1">
                            <input
                              type="checkbox"
                              checked={customTheme.animated}
                              onChange={(e) => updateCustomThemeField('animated', e.target.checked)}
                              className="rounded border-white/10 bg-card text-primary focus:ring-primary focus:ring-offset-0 w-4 h-4 cursor-pointer"
                            />
                            <span className="text-xs font-semibold">Enable Shimmer</span>
                          </label>
                        </div>
                      </div>
                    </div>

                  </div>

                </div>
              </section>

            </div>
          )}
        </main>

      </div>
    </div>
  );
};

export default Setting;