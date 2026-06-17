import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useState, useEffect } from "react";
import Setting from "./pages/Setting";
import { TooltipProvider } from "./components/ui/tooltip";
import Home from "./pages/Home";
import Test from "./pages/Test";
import { PRESET_THEMES, DEFAULT_CUSTOM_THEME, applyTheme, type ThemeConfig } from "./utils/theme";
import { Toaster } from "sonner";

export default function App() {
  const [theme, setTheme] = useState<ThemeConfig | null>(null);

  useEffect(() => {
    const handleThemeChange = (e: Event) => {
      setTheme((e as CustomEvent).detail);
    };
    window.addEventListener('theme-changed', handleThemeChange);

    // Load theme on mount
    const savedThemeId = localStorage.getItem("pdf-shelf-active-theme") || "custom";
    let themeConfig;
    if (savedThemeId === "custom") {
      try {
        const savedCustom = localStorage.getItem("pdf-shelf-custom-theme");
        themeConfig = savedCustom ? JSON.parse(savedCustom) : DEFAULT_CUSTOM_THEME;
      } catch {
        themeConfig = DEFAULT_CUSTOM_THEME;
      }
    } else {
      themeConfig = PRESET_THEMES.find(t => t.id === savedThemeId) || PRESET_THEMES[0];
    }
    applyTheme(themeConfig);

    return () => {
      window.removeEventListener('theme-changed', handleThemeChange);
    };
  }, []);

  return (
    <main className="bg-background text-foreground h-screen p-0 m-0 flex flex-col relative overflow-hidden">
      {/* Background image overlay */}
      {theme && theme.bgImage && (
        <div className="absolute inset-0 theme-bg-image-container pointer-events-none z-0" />
      )}
      
      {/* Background pattern overlay */}
      {theme && theme.pattern !== 'none' && (
        <div 
          className={`theme-pattern-overlay theme-pattern-${theme.pattern} ${theme.animated ? 'theme-animated' : ''}`} 
          style={{ opacity: theme.bgOpacity }}
        />
      )}

      {/* Main app container */}
      <div className="relative z-10 flex-1 flex flex-col min-h-0 bg-transparent">
        <TooltipProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Home isSplit={false} />} />
              <Route path="/settings" element={<Setting />} />
              <Route path="/test" element={<Test />} />
            </Routes>
          </BrowserRouter>
          <Toaster 
            theme={theme?.isDark ? "dark" : "light"} 
            toastOptions={{
              style: {
                background: "var(--card)",
                color: "var(--text)",
                borderColor: "var(--border)"
              }
            }}
          />
        </TooltipProvider>
      </div>
    </main>
  );
}