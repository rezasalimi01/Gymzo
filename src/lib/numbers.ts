import { onlyDigits, parseNumber, toEnDigits } from '@kashi-ui/persian';

/**
 * Converts Persian (۰-۹) and Arabic-Indic (٠-٩) digits to ASCII Latin digits (0-9)
 * while preserving surrounding text, spaces, and punctuation.
 */
export function normalizeDigits(raw: string): string {
  return toEnDigits(raw);
}

/**
 * Keeps only ASCII integer digits (0-9), accepting Persian, Arabic-Indic, and Latin input.
 */
export function sanitizeIntegerInput(raw: string): string {
  return onlyDigits(raw);
}

/**
 * Normalizes decimal strings from Persian/Arabic/English keyboards:
 * - Converts ۰-۹ and ٠-٩ to 0-9
 * - Maps Persian/Arabic decimal separators (٫ ، , /) to "."
 * - Strips invalid characters and keeps at most one decimal point
 */
export function sanitizeDecimalInput(raw: string): string {
  const en = toEnDigits(raw)
    .replace(/[٫،,/]/g, '.')
    .replace(/[^\d.]/g, '');

  const firstDot = en.indexOf('.');
  if (firstDot === -1) return en;
  return en.slice(0, firstDot + 1) + en.slice(firstDot + 1).replace(/\./g, '');
}

/**
 * Safely parses a decimal number typed with Persian, Arabic-Indic, or Latin digits.
 * Never returns NaN; returns undefined when empty or invalid.
 */
export function parseSafeDecimal(raw: string | number | undefined | null): number | undefined {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : undefined;
  }
  if (typeof raw !== 'string') return undefined;
  const cleaned = sanitizeDecimalInput(raw);
  if (!cleaned || cleaned === '.') return undefined;
  const parsed = parseNumber(cleaned);
  return parsed !== null && Number.isFinite(parsed) ? parsed : undefined;
}

/**
 * Safely parses an integer typed with Persian, Arabic-Indic, or Latin digits.
 * Never returns NaN; returns undefined when empty or invalid.
 */
export function parseSafeInt(raw: string | number | undefined | null): number | undefined {
  const n = parseSafeDecimal(raw);
  return n !== undefined ? Math.round(n) : undefined;
}
