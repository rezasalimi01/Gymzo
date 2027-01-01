import type {
  BackupPayload,
  LocalVideoMeta,
  StoredAppData,
} from '../types/gym';
import { DEFAULT_PROGRAM, DEFAULT_SCHEDULE } from '../data/defaultProgram';
import { DEFAULT_ACCENT_HEX, DEFAULT_COLOR_MODE } from './theme';
import { formatJalali, toEnDigits } from '@kashi-ui/persian';
import { normalizeDigits, parseSafeDecimal, parseSafeInt, sanitizeDecimalInput } from './numbers';

const DB_NAME = 'gymzo-offline-db';
const DB_VERSION = 1;
const STORE_STATE = 'app_state';
const STORE_VIDEOS = 'videos';
const STATE_KEY = 'primary';
const FAST_SNAPSHOT_KEY = 'gymzo_fast_snapshot_v1';

interface StoredVideoRecord {
  exerciseId: string;
  blob: Blob;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  updatedAt: string;
}

export function createDefaultAppData(): StoredAppData {
  return {
    version: 1,
    profile: {
      name: '',
      goal: 'muscle_gain',
      onboardingCompleted: false,
      updatedAt: new Date().toISOString(),
    },
    settings: {
      accentHex: DEFAULT_ACCENT_HEX,
      colorMode: DEFAULT_COLOR_MODE,
      autoStartRestTimer: true,
      autoStartExerciseTimer: true,
      soundEnabled: true,
      vibrationEnabled: true,
    },
    schedule: { ...DEFAULT_SCHEDULE },
    weightHistory: [],
    sessions: {},
    program: DEFAULT_PROGRAM,
    updateMeta: {},
  };
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_STATE)) {
        db.createObjectStore(STORE_STATE);
      }
      if (!db.objectStoreNames.contains(STORE_VIDEOS)) {
        db.createObjectStore(STORE_VIDEOS, { keyPath: 'exerciseId' });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

  return dbPromise;
}

function parseDurationFallback(repsText?: string): number | undefined {
  if (!repsText) return undefined;
  const norm = toEnDigits(repsText).replace(/[٫،]/g, '.');
  const minMatch = norm.match(/(\d+(?:\.\d+)?)\s*(?:دقیقه|min)/i);
  if (minMatch) return Math.round(parseFloat(minMatch[1]) * 60);
  const secMatch = norm.match(/(\d+(?:\.\d+)?)\s*(?:ثانیه|sec)/i);
  if (secMatch) return Math.round(parseFloat(secMatch[1]));
  return undefined;
}

function normalizeLoadedData(raw: StoredAppData): StoredAppData {
  const defaults = createDefaultAppData();
  const defaultDurationById = new Map<string, number>();
  for (const day of defaults.program.days) {
    for (const ex of day.exercises) {
      if (ex.durationSeconds) defaultDurationById.set(ex.id, ex.durationSeconds);
    }
  }

  const normalizedProgram = raw.program?.days
    ? {
        ...raw.program,
        days: raw.program.days.map((day) => ({
          ...day,
          exercises: day.exercises.map((ex) => {
            if (ex.isTimed && !ex.durationSeconds) {
              const inferred = defaultDurationById.get(ex.id) ?? parseDurationFallback(ex.repsText);
              return inferred ? { ...ex, durationSeconds: inferred } : ex;
            }
            return ex;
          }),
        })),
      }
    : defaults.program;

  const rawProfile = raw.profile ?? {};
  const normalizedProfile = {
    ...defaults.profile,
    ...rawProfile,
    age: parseSafeInt(rawProfile.age),
    heightCm: parseSafeInt(rawProfile.heightCm),
    weightKg: parseSafeDecimal(rawProfile.weightKg),
  };

  const normalizedWeightHistory = Array.isArray(raw.weightHistory)
    ? raw.weightHistory
        .map((entry) => {
          const weightKg = parseSafeDecimal(entry?.weightKg);
          if (!entry?.isoDate || weightKg === undefined || weightKg <= 0) return null;
          return { ...entry, weightKg };
        })
        .filter((e): e is NonNullable<typeof e> => e !== null)
    : [];

  const normalizedSessions: StoredAppData['sessions'] = {};
  if (raw.sessions && typeof raw.sessions === 'object') {
    for (const [sessId, sess] of Object.entries(raw.sessions)) {
      if (!sess || typeof sess !== 'object') continue;
      const exercises: typeof sess.exercises = {};
      if (sess.exercises && typeof sess.exercises === 'object') {
        for (const [exId, exLog] of Object.entries(sess.exercises)) {
          if (!exLog || typeof exLog !== 'object') continue;
          exercises[exId] = {
            ...exLog,
            sets: Array.isArray(exLog.sets)
              ? exLog.sets.map((s) => ({
                  ...s,
                  weightKg: typeof s.weightKg === 'string' ? sanitizeDecimalInput(s.weightKg) : s.weightKg,
                  reps: typeof s.reps === 'string' ? normalizeDigits(s.reps) : s.reps,
                }))
              : [],
          };
        }
      }
      normalizedSessions[sessId] = { ...sess, exercises };
    }
  }

  return {
    ...defaults,
    ...raw,
    profile: normalizedProfile,
    settings: { ...defaults.settings, ...(raw.settings ?? {}) },
    weightHistory: normalizedWeightHistory,
    sessions: normalizedSessions,
    program: normalizedProgram,
    updateMeta: {
      dismissedVersion:
        typeof raw.updateMeta?.dismissedVersion === 'string'
          ? raw.updateMeta.dismissedVersion
          : undefined,
      lastCheckedAt:
        typeof raw.updateMeta?.lastCheckedAt === 'string'
          ? raw.updateMeta.lastCheckedAt
          : undefined,
    },
  };
}

/** Fast synchronous read so theme & initial shell render immediately with zero flash */
export function loadFastSnapshot(): StoredAppData | null {
  try {
    const raw = localStorage.getItem(FAST_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAppData;
    if (!parsed || typeof parsed !== 'object' || !parsed.program) return null;
    return normalizeLoadedData(parsed);
  } catch {
    return null;
  }
}

function saveFastSnapshot(data: StoredAppData): void {
  try {
    localStorage.setItem(FAST_SNAPSHOT_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors on snapshot mirror; IndexedDB remains source of truth
  }
}

export async function loadAppData(): Promise<StoredAppData> {
  try {
    const db = await openDb();
    const record = await new Promise<StoredAppData | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readonly');
      const store = tx.objectStore(STORE_STATE);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => resolve(req.result as StoredAppData | undefined);
      req.onerror = () => reject(req.error);
    });

    if (record && record.program) {
      const normalized = normalizeLoadedData(record);
      saveFastSnapshot(normalized);
      return normalized;
    }

    const snap = loadFastSnapshot();
    if (snap) return snap;
  } catch {
    const snap = loadFastSnapshot();
    if (snap) return snap;
  }

  return createDefaultAppData();
}

export async function saveAppData(data: StoredAppData): Promise<void> {
  saveFastSnapshot(data);
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readwrite');
      const store = tx.objectStore(STORE_STATE);
      const req = store.put(data, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('IndexedDB save fallback to localStorage only:', err);
  }
}

export async function saveExerciseVideo(exerciseId: string, file: File): Promise<LocalVideoMeta> {
  await requestPersistentStorage();
  const db = await openDb();
  const record: StoredVideoRecord = {
    exerciseId,
    blob: file,
    fileName: file.name,
    mimeType: file.type || 'video/mp4',
    sizeBytes: file.size,
    updatedAt: new Date().toISOString(),
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_VIDEOS, 'readwrite');
    const store = tx.objectStore(STORE_VIDEOS);
    const req = store.put(record);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });

  return {
    exerciseId: record.exerciseId,
    fileName: record.fileName,
    mimeType: record.mimeType,
    sizeBytes: record.sizeBytes,
    updatedAt: record.updatedAt,
  };
}

export async function getExerciseVideoBlob(exerciseId: string): Promise<{ blob: Blob; meta: LocalVideoMeta } | null> {
  const db = await openDb();
  const record = await new Promise<StoredVideoRecord | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE_VIDEOS, 'readonly');
    const store = tx.objectStore(STORE_VIDEOS);
    const req = store.get(exerciseId);
    req.onsuccess = () => resolve(req.result as StoredVideoRecord | undefined);
    req.onerror = () => reject(req.error);
  });

  if (!record) return null;
  return {
    blob: record.blob,
    meta: {
      exerciseId: record.exerciseId,
      fileName: record.fileName,
      mimeType: record.mimeType,
      sizeBytes: record.sizeBytes,
      updatedAt: record.updatedAt,
    },
  };
}

export async function deleteExerciseVideo(exerciseId: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_VIDEOS, 'readwrite');
    const store = tx.objectStore(STORE_VIDEOS);
    const req = store.delete(exerciseId);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function listAllVideoMetas(): Promise<Record<string, LocalVideoMeta>> {
  try {
    const db = await openDb();
    const records = await new Promise<StoredVideoRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, 'readonly');
      const store = tx.objectStore(STORE_VIDEOS);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as StoredVideoRecord[]) ?? []);
      req.onerror = () => reject(req.error);
    });

    const map: Record<string, LocalVideoMeta> = {};
    for (const r of records) {
      map[r.exerciseId] = {
        exerciseId: r.exerciseId,
        fileName: r.fileName,
        mimeType: r.mimeType,
        sizeBytes: r.sizeBytes,
        updatedAt: r.updatedAt,
      };
    }
    return map;
  } catch {
    return {};
  }
}

export async function clearAllVideos(): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_VIDEOS, 'readwrite');
    const store = tx.objectStore(STORE_VIDEOS);
    const req = store.clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (navigator.storage && typeof navigator.storage.persist === 'function') {
    try {
      const already = await navigator.storage.persisted();
      if (already) return true;
      return await navigator.storage.persist();
    } catch {
      return false;
    }
  }
  return false;
}

export async function estimateStorageUsage(): Promise<{
  usageBytes: number;
  quotaBytes: number;
  persisted: boolean;
}> {
  let usageBytes = 0;
  let quotaBytes = 0;
  let persisted = false;

  if (navigator.storage && typeof navigator.storage.estimate === 'function') {
    try {
      const est = await navigator.storage.estimate();
      usageBytes = est.usage ?? 0;
      quotaBytes = est.quota ?? 0;
    } catch {
      // Ignore
    }
  }
  if (navigator.storage && typeof navigator.storage.persisted === 'function') {
    try {
      persisted = await navigator.storage.persisted();
    } catch {
      // Ignore
    }
  }
  return { usageBytes, quotaBytes, persisted };
}

export function buildBackupPayload(data: StoredAppData): BackupPayload {
  const now = new Date();
  return {
    app: 'GymZo',
    schemaVersion: 1,
    exportedAt: now.toISOString(),
    exportedAtJalali: formatJalali(now, { style: 'full' }),
    data,
  };
}

export function buildBackupFilename(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const y = now.getFullYear();
  const m = pad(now.getMonth() + 1);
  const d = pad(now.getDate());
  const hh = pad(now.getHours());
  const mm = pad(now.getMinutes());
  return `gymzo-backup-${y}-${m}-${d}_${hh}-${mm}.json`;
}

export function parseBackupJson(rawText: string): StoredAppData {
  const parsed = JSON.parse(rawText) as BackupPayload | StoredAppData;
  const candidate =
    'app' in parsed && (parsed.app === 'GymZo' || parsed.app === 'Gymzo')
      ? parsed.data
      : (parsed as StoredAppData);

  if (!candidate || typeof candidate !== 'object' || !candidate.program || !candidate.schedule) {
    throw new Error('ساختار فایل پشتیبان معتبر نیست.');
  }

  return normalizeLoadedData(candidate);
}
