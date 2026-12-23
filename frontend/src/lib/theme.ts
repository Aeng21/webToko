const STORAGE_KEY = 'toko_plastik_theme';
const FONT_STORAGE_KEY = 'toko_plastik_font_size';

export type ThemeMode = 'light' | 'dark';
export type FontScale = 'besar' | 'ekstra';

export function getStoredTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Abaikan jika storage diblokir
  }
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function applyTheme(mode: ThemeMode): void {
  const html = document.documentElement;
  if (mode === 'dark') {
    html.classList.add('dark');
  } else {
    html.classList.remove('dark');
  }
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Abaikan
  }
  window.dispatchEvent(new CustomEvent('theme-changed', { detail: { mode } }));
}

export function toggleTheme(): ThemeMode {
  const next: ThemeMode = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
  applyTheme(next);
  return next;
}

export function isDarkMode(): boolean {
  return document.documentElement.classList.contains('dark');
}

export function getStoredFontScale(): FontScale {
  try {
    return localStorage.getItem(FONT_STORAGE_KEY) === 'ekstra' ? 'ekstra' : 'besar';
  } catch {
    return 'besar';
  }
}

export function applyFontScale(scale: FontScale): void {
  const html = document.documentElement;
  if (scale === 'ekstra') {
    html.classList.add('font-xlarge');
  } else {
    html.classList.remove('font-xlarge');
  }
  try {
    localStorage.setItem(FONT_STORAGE_KEY, scale);
  } catch {
    // Abaikan
  }
}

export function toggleFontScale(): FontScale {
  const next: FontScale = document.documentElement.classList.contains('font-xlarge') ? 'besar' : 'ekstra';
  applyFontScale(next);
  return next;
}

export function isExtraLargeFont(): boolean {
  return document.documentElement.classList.contains('font-xlarge');
}

export function initTheme(): ThemeMode {
  const mode = getStoredTheme();
  applyTheme(mode);
  applyFontScale(getStoredFontScale());
  return mode;
}
