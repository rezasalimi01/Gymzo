export interface AccentPreset {
  id: string;
  name: string;
  hex: string;
  swatchLabel: string;
}

export const DEFAULT_ACCENT_HEX = '#C8F135';

export const ACCENT_PRESETS: AccentPreset[] = [
  { id: 'lime', name: 'لیمویی الکتریک', hex: '#C8F135', swatchLabel: 'پیش‌فرض Gymzo' },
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

function channelLuminance(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function getContrastText(hex: string): '#090B07' | '#FFFFFF' {
  const { r, g, b } = hexToRgb(hex);
  const lum =
    0.2126 * channelLuminance(r) +
    0.7152 * channelLuminance(g) +
    0.0722 * channelLuminance(b);
  return lum > 0.44 ? '#090B07' : '#FFFFFF';
}

export function applyAccentTheme(accentHex: string): void {
  const safeHex = normalizeHex(accentHex);
  const { r, g, b } = hexToRgb(safeHex);
  const onAccent = getContrastText(safeHex);
  const root = document.documentElement;

  root.style.setProperty('--accent', safeHex);
  root.style.setProperty('--accent-rgb', `${r} ${g} ${b}`);
  root.style.setProperty('--accent-soft', `rgb(${r} ${g} ${b} / 0.14)`);
  root.style.setProperty('--accent-soft-strong', `rgb(${r} ${g} ${b} / 0.24)`);
  root.style.setProperty('--accent-border', `rgb(${r} ${g} ${b} / 0.34)`);
  root.style.setProperty('--accent-glow', `rgb(${r} ${g} ${b} / 0.32)`);
  root.style.setProperty('--on-accent', onAccent);

  // Sync Kashi CSS brand tokens so Calendar & Kashi widgets match Gymzo seamlessly
  root.style.setProperty('--k-brand-400', safeHex);
  root.style.setProperty('--k-brand-500', safeHex);
  root.style.setProperty('--k-brand-600', safeHex);
  root.style.setProperty('--k-bg-brand', safeHex);
  root.style.setProperty('--k-text-on-brand', onAccent);
  root.style.setProperty('--k-text-brand', safeHex);
  root.style.setProperty('--k-bg-brand-subtle', `rgb(${r} ${g} ${b} / 0.14)`);
  root.style.setProperty('--k-border-brand', `rgb(${r} ${g} ${b} / 0.45)`);

  // Keep status bar / PWA shell cohesive
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', '#070807');
  }
}
