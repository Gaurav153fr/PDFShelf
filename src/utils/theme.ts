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
  // ==========================================
  // LIGHT VERSIONS
  // ==========================================
  {
    id: 'strawberry-milkshake',
    name: 'Strawberry Milkshake 🍓',
    isDark: false,
    bg: '#fff5f7',          // Creamy soft pastel pink
    bgSecondary: '#ffe3e8', // Sweet milk tone
    text: '#5d4037',         // Deep cocoa brown for sharp readability
    textMuted: '#9c786c',    // Balanced warm taupe for secondary text
    accent: '#ff4081',       // High-contrast punchy bubblegum pink
    accentGlow: 'rgba(255, 64, 129, 0.3)',
    border: '#ffccd5',       
    radius: '24px',          // Extra bubbly, hyper-rounded corners
    fontSize: '15px',        
    fontFamily: "'Fredoka', 'Quicksand', sans-serif",
    fontLink: 'https://fonts.googleapis.com/css2?family=Fredoka:wght@400;600;700&family=Quicksand:wght@500;700&display=swap',
    pattern: 'dots', 
    animated: true,
    glowStrength: 1.2,       
  },
  {
    id: 'minimalist-ink',
    name: 'Minimalist Ink 🖋️',
    isDark: false,
    bg: '#ffffff',
    bgSecondary: '#f8f9fa',
    text: '#121212',         // True off-black for crisp reading
    textMuted: '#5a626a',    // Accessible dark grey
    accent: '#000000',
    accentGlow: 'rgba(0, 0, 0, 0.15)',
    border: '#e2e8f0',
    radius: '6px',
    fontSize: '14px',
    fontFamily: "'Inter', sans-serif",
    fontLink: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
    pattern: 'none',
    animated: false,
    glowStrength: 0,
  },
  {
    id: 'nordic-frost',
    name: 'Nordic Frost ❄️',
    isDark: false,
    bg: '#f4f8fa',          // Clean ice-tinted white
    bgSecondary: '#e5eef2', // Soft frozen-pond blue
    text: '#1b2c3f',         // Crisp deep navy for high text contrast
    textMuted: '#5c7085',    // Slate blue for subtext
    accent: '#0083b0',       // Deep clear arctic blue
    accentGlow: 'rgba(0, 131, 176, 0.25)',
    border: '#d2e1e8',
    radius: '10px',
    fontSize: '14px',
    fontFamily: "'Inter', sans-serif",
    pattern: 'grid',
    animated: false,
    glowStrength: 0.5,
  },

  // ==========================================
  // DARK VERSIONS
  // ==========================================
  {
    id: 'midnight-berry',
    name: 'Midnight Berry 🍇✨',
    isDark: true,
    bg: '#16141f',          // Rich blueberry/ube purple canvas
    bgSecondary: '#231f33', // Deep velvety grape card
    text: '#f7f4fc',         // Lavender-white for cozy, stark readability
    textMuted: '#b4a8cc',    // Clear pastel lavender for muted details
    accent: '#ff8da1',       // High-contrast candy pink to pop against dark canvas
    accentGlow: 'rgba(255, 141, 161, 0.45)',
    border: '#352f4a',       
    radius: '24px',          
    fontSize: '15px',
    fontFamily: "'Fredoka', 'Quicksand', sans-serif",
    fontLink: 'https://fonts.googleapis.com/css2?family=Fredoka:wght@400;600;700&family=Quicksand:wght@500;700&display=swap',
    pattern: 'dots', 
    animated: true,
    glowStrength: 1.4,       
  },
  {
    id: 'neon-cyberpunk',
    name: 'Cyberpunk',
    isDark: true,
    bg: '#0a0b10',
    bgSecondary: '#12141d',
    text: '#00ffcc',         // Radioactive teal
    textMuted: '#7382a4',    // Clean matrix slate
    accent: '#ff0055',       // High-voltage hot pink
    accentGlow: 'rgba(255, 0, 85, 0.6)',
    border: '#352f4a', 
    radius: '0px',           // Industrial hard edges
    fontSize: '13px',
    fontFamily: "'JetBrains Mono', monospace",
    fontLink: 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap',
    pattern: 'neon-grid',
    animated: true,
    glowStrength: 3.5,
  },
  {
    id: 'aurora-shift',
    name: 'Aurora Shift 🌌',
    isDark: true,
    bg: '#070a13',          // Abyssal deep night sky
    bgSecondary: '#101726', // Deep translucent northern sky
    text: '#f1f5f9',         // Diamond white
    textMuted: '#94a3b8',    // Nebular fog grey
    accent: '#38bdf8',       // Crisp neon aurora cyan
    accentGlow: 'rgba(56, 189, 248, 0.5)',
    border: 'rgba(255, 255, 255, 0.08)',
    radius: '12px',
    fontSize: '14px',
    fontFamily: "'Inter', sans-serif",
    pattern: 'gradient-glow',
    animated: true,
    glowStrength: 2,
  },
  {
    id: 'charcoal-obsidian',
    name: 'Obsidian Matte 🖤',
    isDark: true,
    bg: '#121212',          // Clean pure dark mode base
    bgSecondary: '#1e1e1e', // Elevated charcoal panel
    text: '#f5f5f5',         // Soft clean bright grey to reduce eye bleed
    textMuted: '#9e9e9e',    
    accent: '#bb86fc',       // Electric high-contrast lavender
    accentGlow: 'rgba(187, 134, 252, 0.35)',
    border: '#2c2c2c',
    radius: '8px',
    fontSize: '14px',
    fontFamily: "'Inter', sans-serif",
    pattern: 'none',
    animated: false,
    glowStrength: 1,
  },
  {
  id: 'liquid-glass',
  name: 'Liquid Glass 💧',
  isDark: false,
  bg: '#eef2f7',          // Ultra-smooth, pale ceramic blue-grey
  bgSecondary: 'rgba(255, 255, 255, 0.65)', // High translucency
  text: '#1e293b',         
  textMuted: '#64748b',    
  accent: '#007aff',       // Classic crisp Apple iOS Blue
  accentGlow: 'rgba(0, 122, 255, 0.4)',
  border: 'rgba(255, 255, 255, 0.8)', // Pure white border creates a "glass edge" highlight
  radius: '16px',          // Smoothly curved corners
  fontSize: '14px',
  fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  pattern: 'gradient-glow', // Gives that underlying fluid movement
  animated: true,
  glowStrength: 1.5,       
},
{
  id: 'vaporwave-sunset',
  name: 'Vaporwave Sunset 🏄‍♂️',
  isDark: true,
  bg: '#1a0b2e',          // Deep retro-purple dusk sky
  bgSecondary: '#2d124d', // Dark neon violet
  text: '#00ffff',         // Brilliant bright cyan
  textMuted: '#9a73d9',    // Soft pastel amethyst
  accent: '#fca3fc',       // Holographic soft magenta pink
  accentGlow: 'rgba(252, 163, 252, 0.5)',
  border: '#ff66cc',       
  radius: '12px',
  fontSize: '14px',
  fontFamily: "'Trebuchet MS', sans-serif",
  pattern: 'grid',         // Evokes the classic retro 3D perspective grid
  animated: true,
  glowStrength: 2.5,
},{
  id: 'vintage-parchment',
  name: 'Vintage Parchment 📜',
  isDark: false,
  bg: '#f1e6d2',          // Aged, warm book page beige
  bgSecondary: '#e6d5ba', // Deep card stock / leather binding overlay
  text: '#2b1a09',         // Charcoal iron-gall ink dark brown
  textMuted: '#705c47',    // Weathered sepia script ink
  accent: '#bd5319',       // Burnt terracotta orange
  accentGlow: 'rgba(189, 83, 25, 0.15)',
  border: '#c4b092',       
  radius: '4px',           // Crisp, clean paper-cut book edges
  fontSize: '14px',
  fontFamily: "'Georgia', 'Times New Roman', serif", // Classy serif styling
  pattern: 'none',
  animated: false,
  glowStrength: 0,
},
{
  id: 'bioluminescent-deep',
  name: 'Bioluminescent Deep 🪼',
  isDark: true,
  bg: '#040d12',          // Abyssal trench black-green
  bgSecondary: '#0b192c', // Deep oceanic navy hull
  text: '#93deff',         // Luminous pale blue water reflection
  textMuted: '#447799',    // Murky ocean twilight blue
  accent: '#00ffcc',       // High-frequency jellyfish teal/cyan
  accentGlow: 'rgba(0, 255, 204, 0.6)',
  border: '#183d3d',       
  radius: '14px',
  fontSize: '14px',
  fontFamily: "'Inter', sans-serif",
  pattern: 'gradient-glow', // Perfectly emulates moving underwater ambient light
  animated: true,
  glowStrength: 3.0,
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
  fontFamily: "'Inter', sans-serif",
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
  
  // FIXED: Explicitly maps the text inside components utilizing the primary color
  // directly matching readability expectations for contrasting overlays
  root.style.setProperty(
    '--primary-foreground', 
    theme.id === 'strawberry-milkshake' || !theme.isDark ? '#ffffff' : '#000000'
  );
  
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

  // Dispatch custom event so root layout can re-render overlay patterns/images
  window.dispatchEvent(new CustomEvent('theme-changed', { detail: theme }));
};