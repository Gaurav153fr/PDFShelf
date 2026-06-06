// theme.ts

export interface ThemeConfig {
  id: string;
  name: string;
  isDark: boolean;
  bg: string;
  bgSecondary: string;
  text: string;
  textMuted: string;
  accent: string;
  accentGlow: string;
  border: string;
  radius: string; // e.g. "8px"
  fontSize: string; // e.g. "14px"
  fontFamily: string; // e.g. "Inter, sans-serif"
  fontLink?: string; // Optional Google Font CSS URL
  pattern: 'none' | 'grid' | 'dots' | 'stripes' | 'neon-grid' | 'gradient-glow';
  bgImage?: string; // Optional custom background image URL
  bgOpacity?: number; // 0 to 1
  animated: boolean;
  glowStrength: number; // 0 to 5
}

export const PRESET_THEMES: ThemeConfig[] = [
  {
    id: 'cyberpunk',
    name: 'Cyberpunk 2077',
    isDark: true,
    bg: '#0d0e15',
    bgSecondary: '#151821',
    text: '#00ffcc',
    textMuted: '#6272a4',
    accent: '#ff0055',
    accentGlow: 'rgba(255, 0, 85, 0.6)',
    border: '#ff0055',
    radius: '0px',
    fontSize: '13px',
    fontFamily: "'JetBrains Mono Variable', monospace",
    pattern: 'neon-grid',
    animated: true,
    glowStrength: 3,
  },
  {
    id: 'cute-pink',
    name: 'Cursy Cute Pink',
    isDark: false,
    bg: '#fff0f5',
    bgSecondary: '#ffe4e1',
    text: '#8b4513',
    textMuted: '#bc8f8f',
    accent: '#ff69b4',
    accentGlow: 'rgba(255, 105, 180, 0.4)',
    border: '#ffb6c1',
    radius: '20px',
    fontSize: '14px',
    fontFamily: "'Comfortaa', 'Playpen Sans', cursive",
    fontLink: 'https://fonts.googleapis.com/css2?family=Comfortaa:wght@400;700&family=Playpen+Sans:wght@400;600;700&display=swap',
    pattern: 'dots',
    animated: true,
    glowStrength: 1,
  },
  {
    id: 'minimalist',
    name: 'Minimalist Ink',
    isDark: false,
    bg: '#ffffff',
    bgSecondary: '#f8f9fa',
    text: '#1a1a1a',
    textMuted: '#6c757d',
    accent: '#000000',
    accentGlow: 'rgba(0, 0, 0, 0.1)',
    border: '#e9ecef',
    radius: '4px',
    fontSize: '14px',
    fontFamily: "'Inter', sans-serif",
    fontLink: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap',
    pattern: 'none',
    animated: false,
    glowStrength: 0,
  },
  {
    id: 'aurora',
    name: 'Aurora Shift',
    isDark: true,
    bg: '#0b0f19',
    bgSecondary: 'rgba(18, 24, 38, 0.7)',
    text: '#e2e8f0',
    textMuted: '#94a3b8',
    accent: '#38bdf8',
    accentGlow: 'rgba(56, 189, 248, 0.5)',
    border: 'rgba(255, 255, 255, 0.12)',
    radius: '12px',
    fontSize: '14px',
    fontFamily: "'Inter', sans-serif",
    fontLink: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap',
    pattern: 'gradient-glow',
    animated: true,
    glowStrength: 2,
  },
  {
    id: 'material-ui',
    name: 'Material Expressive',
    isDark: true,
    bg: '#121212',
    bgSecondary: '#1e1e1e',
    text: '#e0e0e0',
    textMuted: '#a0a0a0',
    accent: '#bb86fc',
    accentGlow: 'rgba(187, 134, 252, 0.4)',
    border: '#2e2e2e',
    radius: '8px',
    fontSize: '14px',
    fontFamily: "'Roboto', sans-serif",
    fontLink: 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap',
    pattern: 'none',
    animated: false,
    glowStrength: 1,
  }
];

export const DEFAULT_CUSTOM_THEME: ThemeConfig = {
  id: 'custom',
  name: 'My Custom Theme',
  isDark: true,
  bg: '#0a0a0c',
  bgSecondary: '#141418',
  text: '#ffffff',
  textMuted: '#8f8f9b',
  accent: '#6366f1',
  accentGlow: 'rgba(99, 102, 241, 0.4)',
  border: 'rgba(255, 255, 255, 0.1)',
  radius: '10px',
  fontSize: '14px',
  fontFamily: "'JetBrains Mono Variable', monospace",
  pattern: 'none',
  animated: false,
  glowStrength: 1,
  bgOpacity: 0.8,
};

export const applyTheme = (theme: ThemeConfig) => {
  const root = document.documentElement;

  // Set standard theme variables
  root.style.setProperty('--background', theme.bg);
  root.style.setProperty('--foreground', theme.text);
  root.style.setProperty('--card', theme.bgSecondary);
  root.style.setProperty('--card-foreground', theme.text);
  root.style.setProperty('--popover', theme.bgSecondary);
  root.style.setProperty('--popover-foreground', theme.text);
  root.style.setProperty('--primary', theme.accent);
  root.style.setProperty('--primary-foreground', theme.isDark ? '#000000' : '#ffffff');
  root.style.setProperty('--secondary', theme.bgSecondary);
  root.style.setProperty('--secondary-foreground', theme.text);
  root.style.setProperty('--muted', theme.bgSecondary);
  root.style.setProperty('--muted-foreground', theme.textMuted);
  root.style.setProperty('--accent', theme.bgSecondary);
  root.style.setProperty('--accent-foreground', theme.accent);
  root.style.setProperty('--border', theme.border);
  root.style.setProperty('--input', theme.border);
  root.style.setProperty('--ring', theme.accent);
  root.style.setProperty('--radius', theme.radius);

  // Set custom theme specific variables
  root.style.setProperty('--theme-bg-secondary', theme.bgSecondary);
  root.style.setProperty('--theme-text-muted', theme.textMuted);
  root.style.setProperty('--theme-accent-glow', theme.accentGlow);
  root.style.setProperty('--theme-font-size', theme.fontSize);
  root.style.setProperty('--theme-font-family', theme.fontFamily);
  root.style.setProperty('--theme-glow-strength', `${theme.glowStrength}`);
  
  if (theme.bgImage) {
    root.style.setProperty('--theme-bg-image', `url(${theme.bgImage})`);
    root.style.setProperty('--theme-bg-opacity', `${theme.bgOpacity ?? 0.8}`);
  } else {
    root.style.removeProperty('--theme-bg-image');
    root.style.removeProperty('--theme-bg-opacity');
  }

  // Handle dark / light class
  if (theme.isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  // Manage Dynamic Google Font stylesheet imports
  const fontLinkId = 'theme-dynamic-font';
  let fontLinkEl = document.getElementById(fontLinkId) as HTMLLinkElement;
  if (theme.fontLink) {
    if (!fontLinkEl) {
      fontLinkEl = document.createElement('link');
      fontLinkEl.id = fontLinkId;
      fontLinkEl.rel = 'stylesheet';
      document.head.appendChild(fontLinkEl);
    }
    fontLinkEl.href = theme.fontLink;
  } else if (fontLinkEl) {
    fontLinkEl.remove();
  }
};
