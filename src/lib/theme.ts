import type { ColorMode } from '../types/gym';

export interface AccentPreset {
  id: string;
  name: string;
  hex: string;
  swatchLabel: string;
}

export const DEFAULT_ACCENT_HEX = '#C8F135';
export const DEFAULT_COLOR_MODE: ColorMode = 'dark';

export const ACCENT_PRESETS: AccentPreset[] = [
  { id: 'lime', name: 'لیمویی الکتریک', hex: '#C8F135', swatchLabel: 'پیش‌فرض GymZo' },
  { id: 'emerald', name: 'زمردی ورزشی', hex: '#22E58B', swatchLabel: 'تازه و پرانرژی' },
  { id: 'cyan', name: 'فیروزه‌ای نئون', hex: '#22D3EE', swatchLabel: 'سرد و تمرکز بالا' },
  { id: 'orange', name: 'نارنجی انرژی', hex: '#FF7A2F', swatchLabel: 'قدرتی و گرم' },
  { id: 'violet', name: 'بنفش شب', hex: '#A78BFA', swatchLabel: 'مدرن و آرام' },
  { id: 'rose', name: 'رز پرانرژی', hex: '#FB7185', swatchLabel: 'متمایز و تند' },
];

export function normalizeHex(hex: string): string {
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return `#${cleaned
      .split('')
      .map((c) => c + c)
      .join('')
      .toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return DEFAULT_ACCENT_HEX;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const n = normalizeHex(hex).slice(1);
  return {
    r: parseInt(n.slice(0, 2), 16),
    g: parseInt(n.slice(2, 4), 16),
    b: parseInt(n.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${clamp(r).toString(16).padStart(2, '0')}${clamp(g).toString(16).padStart(2, '0')}${clamp(b).toString(16).padStart(2, '0')}`.toUpperCase();
}

function channelLuminance(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function relativeLuminance(r: number, g: number, b: number): number {
  return (
    0.2126 * channelLuminance(r) +
    0.7152 * channelLuminance(g) +
    0.0722 * channelLuminance(b)
  );
}

export function contrastRatio(lum1: number, lum2: number): number {
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getContrastText(hex: string): '#090B07' | '#FFFFFF' {
  const { r, g, b } = hexToRgb(hex);
  const lum = relativeLuminance(r, g, b);
  return lum > 0.42 ? '#090B07' : '#FFFFFF';
}

/**
 * Ensures readable accent color when rendered as text/icons on a light background
 * (WCAG AA >= 4.6:1 against #F6F8F3), while preserving the original hue.
 */
export function getAccessibleAccentText(hex: string, mode: ColorMode): string {
  const safe = normalizeHex(hex);
  if (mode === 'dark') return safe;

  const { r, g, b } = hexToRgb(safe);
  const lightBgLum = relativeLuminance(245, 247, 242);

  let factor = 1;
  while (factor > 0.18) {
    const nr = r * factor;
    const ng = g * factor;
    const nb = b * factor;
    if (contrastRatio(lightBgLum, relativeLuminance(nr, ng, nb)) >= 4.8) {
      return rgbToHex(nr, ng, nb);
    }
    factor -= 0.04;
  }

  return rgbToHex(r * 0.25, g * 0.25, b * 0.25);
}

export function applyTheme(accentHex: string, colorMode: ColorMode = 'dark'): void {
  const safeHex = normalizeHex(accentHex);
  const { r, g, b } = hexToRgb(safeHex);
  const onAccent = getContrastText(safeHex);
  const accentText = getAccessibleAccentText(safeHex, colorMode);
  const { r: tr, g: tg, b: tb } = hexToRgb(accentText);
  const root = document.documentElement;

  root.dataset.theme = colorMode;
  root.style.colorScheme = colorMode;

  root.style.setProperty('--accent', safeHex);
  root.style.setProperty('--accent-rgb', `${r} ${g} ${b}`);
  root.style.setProperty('--accent-text', accentText);
  root.style.setProperty('--accent-soft', `rgb(${r} ${g} ${b} / ${colorMode === 'dark' ? '0.14' : '0.20'})`);
  root.style.setProperty('--accent-soft-strong', `rgb(${r} ${g} ${b} / ${colorMode === 'dark' ? '0.24' : '0.32'})`);
  root.style.setProperty('--accent-border', `rgb(${tr} ${tg} ${tb} / ${colorMode === 'dark' ? '0.36' : '0.34'})`);
  root.style.setProperty('--accent-glow', `rgb(${r} ${g} ${b} / ${colorMode === 'dark' ? '0.32' : '0.28'})`);
  root.style.setProperty('--on-accent', onAccent);

  // Sync Kashi CSS brand tokens so Calendar & Kashi widgets match GymZo seamlessly
  root.style.setProperty('--k-brand-400', accentText);
  root.style.setProperty('--k-brand-500', safeHex);
  root.style.setProperty('--k-brand-600', accentText);
  root.style.setProperty('--k-bg-brand', safeHex);
  root.style.setProperty(
    '--k-bg-brand-hover',
    `color-mix(in srgb, ${safeHex} 88%, ${colorMode === 'dark' ? '#FFFFFF' : '#000000'})`,
  );
  root.style.setProperty('--k-text-on-brand', onAccent);
  root.style.setProperty('--k-text-brand', accentText);
  root.style.setProperty('--k-bg-brand-subtle', `rgb(${r} ${g} ${b} / ${colorMode === 'dark' ? '0.14' : '0.22'})`);
  root.style.setProperty('--k-border-brand', `rgb(${tr} ${tg} ${tb} / 0.42)`);
  root.style.setProperty('--k-ring-brand', `0 0 0 4px rgb(${r} ${g} ${b} / ${colorMode === 'dark' ? '0.28' : '0.32'})`);

  // Keep status bar / PWA shell cohesive
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', colorMode === 'dark' ? '#070807' : '#f4f6f1');
  }
  const schemeMeta = document.querySelector('meta[name="color-scheme"]');
  if (schemeMeta) {
    schemeMeta.setAttribute('content', colorMode);
  }
}

/** Backwards-compatible helper */
export function applyAccentTheme(accentHex: string): void {
  const mode = (document.documentElement.dataset.theme as ColorMode) || 'dark';
  applyTheme(accentHex, mode === 'light' ? 'light' : 'dark');
}
