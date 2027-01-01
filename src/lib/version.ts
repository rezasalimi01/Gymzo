export type VersionNoteType = 'new' | 'improved' | 'fix';

export interface VersionNote {
  type: VersionNoteType;
  text: string;
}

export interface VersionManifest {
  version: string;
  releasedAt?: string;
  title?: string;
  releaseUrl?: string;
  notes: VersionNote[];
}

export const APP_VERSION: string =
  typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '0.0.31';

/**
 * Fallback metadata for the bundled version when offline or before fetching version.json.
 */
export const BUNDLED_VERSION_INFO: VersionManifest = {
  version: APP_VERSION,
  releasedAt: '۱۴۰۵/۱۰/۱۱',
  title: 'تثبیت ارتفاع روزهای تمرین و رفع برش سایه',
  releaseUrl: 'https://github.com/rezasalimi01/Gymzo/releases',
  notes: [
    { type: 'fix', text: 'رفع بریدگی پایین نوار روزهای تمرین تا سایه‌ی درخشان کپسول فعال کامل دیده شود' },
    { type: 'fix', text: 'ثابت ماندن ارتفاع کارت روز و حذف پرش عمودی و جانبی هنگام تعویض بین روزهای تمرین' },
    { type: 'improved', text: 'افزودن انیمیشن لغزشی روی دکمه‌های گام پرش (۵ و ۱۰ ثانیه) داخل منوی شیشه‌ای پلیر' },
    { type: 'improved', text: 'هماهنگی بیشتر فاصله‌ی بالای صفحه و مرکز‌سازی افقی نوار روزها بدون اثر روی اسکرول عمودی' },
  ],
};

function parseVersionParts(raw: string): [number, number, number] {
  const cleaned = raw.trim().replace(/^v/i, '').split('-')[0];
  const parts = cleaned.split('.').map((p) => {
    const n = Number.parseInt(p, 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  });
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
}

/**
 * Returns 1 if a > b, -1 if a < b, 0 if equal.
 */
export function compareSemver(a: string, b: string): number {
  const pa = parseVersionParts(a);
  const pb = parseVersionParts(b);
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] > pb[i]) return 1;
    if (pa[i] < pb[i]) return -1;
  }
  return 0;
}

export async function fetchRemoteVersion(): Promise<VersionManifest | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 6500);

  try {
    const base = import.meta.env.BASE_URL || '/';
    const url = `${base}version.json?t=${Date.now()}`;
    const res = await fetch(url, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return null;

    const json = (await res.json()) as Partial<VersionManifest>;
    if (!json || typeof json.version !== 'string' || !json.version.trim()) {
      return null;
    }

    const validNotes: VersionNote[] = Array.isArray(json.notes)
      ? json.notes.filter(
          (n): n is VersionNote =>
            Boolean(n) &&
            typeof n.text === 'string' &&
            (n.type === 'new' || n.type === 'improved' || n.type === 'fix'),
        )
      : [];

    return {
      version: json.version.trim().replace(/^v/i, ''),
      releasedAt: typeof json.releasedAt === 'string' ? json.releasedAt : undefined,
      title: typeof json.title === 'string' ? json.title : undefined,
      releaseUrl: typeof json.releaseUrl === 'string' ? json.releaseUrl : undefined,
      notes: validNotes,
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}
