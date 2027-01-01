import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  AppSettings,
  Exercise,
  LocalVideoMeta,
  SessionLog,
  StoredAppData,
  UpdateMeta,
  UserProfile,
  WeekdayIndex,
  WeeklySchedule,
} from '../types/gym';
import {
  clearAllVideos,
  createDefaultAppData,
  deleteExerciseVideo,
  listAllVideoMetas,
  loadAppData,
  loadFastSnapshot,
  saveAppData,
  saveExerciseVideo,
} from '../lib/storage';
import { applyTheme } from '../lib/theme';
import { getIranWeekdayIndex, getTodayIso } from '../lib/jalali';
import { parseSafeDecimal } from '../lib/numbers';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'warning' | 'danger';
}

export interface RestTimerState {
  active: boolean;
  running: boolean;
  kind: 'rest' | 'exercise';
  totalSeconds: number;
  remainingSeconds: number;
  label: string;
}

interface AppContextValue {
  ready: boolean;
  data: StoredAppData;
  videoMetas: Record<string, LocalVideoMeta>;
  todayIso: string;
  todayWeekday: WeekdayIndex;
  todayWorkoutDayId: string | null;
  toasts: ToastItem[];
  restTimer: RestTimerState;
  activeVideoExercise: Exercise | null;

  showToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;

  updateProfile: (patch: Partial<UserProfile>) => void;
  addWeightEntry: (weightKg: number, isoDate?: string) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  patchUpdateMeta: (patch: Partial<UpdateMeta>) => void;
  setDaySchedule: (weekday: WeekdayIndex, workoutDayId: string | null) => void;
  replaceSchedule: (next: WeeklySchedule) => void;

  ensureSession: (isoDate: string, workoutDayId: string) => SessionLog;
  toggleSetComplete: (isoDate: string, workoutDayId: string, exercise: Exercise, setIndex: number) => void;
  updateSetField: (
    isoDate: string,
    workoutDayId: string,
    exercise: Exercise,
    setIndex: number,
    field: 'weightKg' | 'reps',
    value: string,
  ) => void;
  finishSession: (isoDate: string, workoutDayId: string) => void;

  openVideoForExercise: (exercise: Exercise) => void;
  closeVideoSheet: () => void;
  uploadExerciseVideo: (exerciseId: string, file: File) => Promise<void>;
  removeExerciseVideo: (exerciseId: string) => Promise<void>;
  wipeAllVideos: () => Promise<void>;

  startRestTimer: (seconds: number, label: string, kind?: 'rest' | 'exercise') => void;
  startExerciseTimer: (exercise: Exercise) => void;
  adjustRestTimer: (deltaSeconds: number) => void;
  toggleRestTimerPause: () => void;
  stopRestTimer: () => void;

  importFullBackup: (incoming: StoredAppData) => Promise<void>;
  resetProgramProgress: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function playSoftChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.42);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.44);
  } catch {
    // Audio playback blocked before interaction
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const initialSnap = useMemo(() => loadFastSnapshot() ?? createDefaultAppData(), []);
  const [data, setData] = useState<StoredAppData>(initialSnap);
  const [ready, setReady] = useState(false);
  const [videoMetas, setVideoMetas] = useState<Record<string, LocalVideoMeta>>({});
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [activeVideoExercise, setActiveVideoExercise] = useState<Exercise | null>(null);
  const [restTimer, setRestTimer] = useState<RestTimerState>({
    active: false,
    running: false,
    kind: 'rest',
    totalSeconds: 60,
    remainingSeconds: 60,
    label: '',
  });

  const dataRef = useRef(data);
  dataRef.current = data;

  // Apply accent color + light/dark mode immediately on mount & every change
  useEffect(() => {
    applyTheme(data.settings.accentHex, data.settings.colorMode ?? 'dark');
  }, [data.settings.accentHex, data.settings.colorMode]);

  // Hydrate from IndexedDB once on boot
  useEffect(() => {
    let alive = true;
    (async () => {
      const [loaded, metas] = await Promise.all([loadAppData(), listAllVideoMetas()]);
      if (!alive) return;
      setData(loaded);
      applyTheme(loaded.settings.accentHex, loaded.settings.colorMode ?? 'dark');
      setVideoMetas(metas);
      setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const persist = useCallback((updater: (prev: StoredAppData) => StoredAppData) => {
    setData((prev) => {
      const next = updater(prev);
      void saveAppData(next);
      return next;
    });
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastItem['tone'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3200);
    },
    [dismissToast],
  );

  // Persistent rest timer tick across all routes
  useEffect(() => {
    if (!restTimer.active || !restTimer.running) return;
    const id = window.setInterval(() => {
      setRestTimer((prev) => {
        if (!prev.active || !prev.running) return prev;
        if (prev.remainingSeconds <= 1) {
          if (dataRef.current.settings.soundEnabled) playSoftChime();
          if (dataRef.current.settings.vibrationEnabled && 'vibrate' in navigator) {
            navigator.vibrate?.([140, 80, 140]);
          }
          showToast(
            prev.kind === 'exercise'
              ? `زمان حرکت «${prev.label}» تمام شد!`
              : 'زمان استراحت تمام شد؛ آماده‌ی ست بعدی!',
            'success',
          );
          return { ...prev, active: false, running: false, remainingSeconds: 0 };
        }
        return { ...prev, remainingSeconds: prev.remainingSeconds - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [restTimer.active, restTimer.running, showToast]);

  const startRestTimer = useCallback(
    (seconds: number, label: string, kind: 'rest' | 'exercise' = 'rest') => {
      const safe = Math.max(5, Math.round(seconds));
      setRestTimer({
        active: true,
        running: true,
        kind,
        totalSeconds: safe,
        remainingSeconds: safe,
        label,
      });
    },
    [],
  );

  const startExerciseTimer = useCallback(
    (exercise: Exercise) => {
      if (!exercise.durationSeconds) return;
      startRestTimer(exercise.durationSeconds, exercise.name, 'exercise');
    },
    [startRestTimer],
  );

  const adjustRestTimer = useCallback((deltaSeconds: number) => {
    setRestTimer((prev) => {
      const nextRemaining = Math.max(5, prev.remainingSeconds + deltaSeconds);
      const nextTotal = Math.max(prev.totalSeconds, nextRemaining);
      return { ...prev, remainingSeconds: nextRemaining, totalSeconds: nextTotal };
    });
  }, []);

  const toggleRestTimerPause = useCallback(() => {
    setRestTimer((prev) => ({ ...prev, running: !prev.running }));
  }, []);

  const stopRestTimer = useCallback(() => {
    setRestTimer((prev) => ({ ...prev, active: false, running: false, remainingSeconds: 0 }));
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      persist((prev) => {
        const sanitizedPatch: Partial<UserProfile> = { ...patch };
        if ('age' in patch) {
          sanitizedPatch.age =
            typeof patch.age === 'number' && Number.isFinite(patch.age) && patch.age > 0
              ? Math.round(patch.age)
              : undefined;
        }
        if ('heightCm' in patch) {
          sanitizedPatch.heightCm =
            typeof patch.heightCm === 'number' && Number.isFinite(patch.heightCm) && patch.heightCm > 0
              ? Math.round(patch.heightCm)
              : undefined;
        }
        if ('weightKg' in patch) {
          sanitizedPatch.weightKg = parseSafeDecimal(patch.weightKg);
          if (sanitizedPatch.weightKg !== undefined && sanitizedPatch.weightKg <= 0) {
            sanitizedPatch.weightKg = undefined;
          }
        }

        const nextWeight = sanitizedPatch.weightKg;
        const nextHistory = [...prev.weightHistory];
        const today = getTodayIso();

        if (typeof nextWeight === 'number' && Number.isFinite(nextWeight) && nextWeight > 0) {
          const existingIdx = nextHistory.findIndex((e) => e.isoDate === today);
          if (existingIdx >= 0) {
            nextHistory[existingIdx] = { ...nextHistory[existingIdx], weightKg: nextWeight };
          } else {
            nextHistory.push({ id: `w-${Date.now()}`, isoDate: today, weightKg: nextWeight });
          }
          nextHistory.sort((a, b) => a.isoDate.localeCompare(b.isoDate));
        }

        return {
          ...prev,
          profile: {
            ...prev.profile,
            ...sanitizedPatch,
            updatedAt: new Date().toISOString(),
          },
          weightHistory: nextHistory,
        };
      });
    },
    [persist],
  );

  const addWeightEntry = useCallback(
    (weightKg: number, isoDate: string = getTodayIso()) => {
      if (!Number.isFinite(weightKg) || weightKg <= 0) return;
      persist((prev) => {
        const nextHistory = [...prev.weightHistory];
        const idx = nextHistory.findIndex((e) => e.isoDate === isoDate);
        if (idx >= 0) {
          nextHistory[idx] = { ...nextHistory[idx], weightKg };
        } else {
          nextHistory.push({ id: `w-${Date.now()}`, isoDate, weightKg });
        }
        nextHistory.sort((a, b) => a.isoDate.localeCompare(b.isoDate));

        return {
          ...prev,
          profile: {
            ...prev.profile,
            weightKg: nextHistory[nextHistory.length - 1]?.weightKg ?? weightKg,
            updatedAt: new Date().toISOString(),
          },
          weightHistory: nextHistory,
        };
      });
      showToast('وزن جدید ثبت شد.', 'success');
    },
    [persist, showToast],
  );

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      persist((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
    },
    [persist],
  );

  const patchUpdateMeta = useCallback(
    (patch: Partial<UpdateMeta>) => {
      persist((prev) => ({
        ...prev,
        updateMeta: { ...(prev.updateMeta ?? {}), ...patch },
      }));
    },
    [persist],
  );

  const setDaySchedule = useCallback(
    (weekday: WeekdayIndex, workoutDayId: string | null) => {
      persist((prev) => ({
        ...prev,
        schedule: { ...prev.schedule, [weekday]: workoutDayId },
      }));
    },
    [persist],
  );

  const replaceSchedule = useCallback(
    (next: WeeklySchedule) => {
      persist((prev) => ({ ...prev, schedule: next }));
      showToast('چیدمان هفته به‌روز شد.', 'success');
    },
    [persist, showToast],
  );

  const buildEmptySession = useCallback(
    (isoDate: string, workoutDayId: string): SessionLog => {
      const day = dataRef.current.program.days.find((d) => d.id === workoutDayId);
      return {
        id: `${isoDate}_${workoutDayId}`,
        isoDate,
        workoutDayId,
        workoutTitle: day ? `روز ${day.dayNumber} — ${day.title}` : workoutDayId,
        startedAt: new Date().toISOString(),
        completed: false,
        exercises: {},
      };
    },
    [],
  );

  const ensureSession = useCallback(
    (isoDate: string, workoutDayId: string): SessionLog => {
      const id = `${isoDate}_${workoutDayId}`;
      const existing = dataRef.current.sessions[id];
      if (existing) return existing;
      const created = buildEmptySession(isoDate, workoutDayId);
      persist((prev) => ({
        ...prev,
        sessions: { ...prev.sessions, [id]: created },
      }));
      return created;
    },
    [buildEmptySession, persist],
  );

  const toggleSetComplete = useCallback(
    (isoDate: string, workoutDayId: string, exercise: Exercise, setIndex: number) => {
      const sessionId = `${isoDate}_${workoutDayId}`;
      let becameCompleted = false;

      persist((prev) => {
        const day = prev.program.days.find((d) => d.id === workoutDayId);
        const currentSession: SessionLog =
          prev.sessions[sessionId] ?? {
            id: sessionId,
            isoDate,
            workoutDayId,
            workoutTitle: day ? `روز ${day.dayNumber} — ${day.title}` : workoutDayId,
            startedAt: new Date().toISOString(),
            completed: false,
            exercises: {},
          };

        const existingEx = currentSession.exercises[exercise.id] ?? {
          exerciseId: exercise.id,
          sets: Array.from({ length: exercise.sets }, () => ({ completed: false })),
        };
        const nextSets = Array.from({ length: Math.max(exercise.sets, existingEx.sets.length) }, (_, idx) => {
          return existingEx.sets[idx] ? { ...existingEx.sets[idx] } : { completed: false };
        });

        const nextVal = !nextSets[setIndex].completed;
        becameCompleted = nextVal;
        nextSets[setIndex] = {
          ...nextSets[setIndex],
          completed: nextVal,
          completedAt: nextVal ? new Date().toISOString() : undefined,
        };

        return {
          ...prev,
          sessions: {
            ...prev.sessions,
            [sessionId]: {
              ...currentSession,
              exercises: {
                ...currentSession.exercises,
                [exercise.id]: {
                  ...existingEx,
                  sets: nextSets,
                },
              },
            },
          },
        };
      });

      if (becameCompleted && dataRef.current.settings.autoStartRestTimer && exercise.restSeconds) {
        startRestTimer(exercise.restSeconds, exercise.name);
      }
      if (becameCompleted && dataRef.current.settings.vibrationEnabled && 'vibrate' in navigator) {
        navigator.vibrate?.(25);
      }
    },
    [persist, startRestTimer],
  );

  const updateSetField = useCallback(
    (
      isoDate: string,
      workoutDayId: string,
      exercise: Exercise,
      setIndex: number,
      field: 'weightKg' | 'reps',
      value: string,
    ) => {
      const sessionId = `${isoDate}_${workoutDayId}`;
      persist((prev) => {
        const day = prev.program.days.find((d) => d.id === workoutDayId);
        const currentSession: SessionLog =
          prev.sessions[sessionId] ?? {
            id: sessionId,
            isoDate,
            workoutDayId,
            workoutTitle: day ? `روز ${day.dayNumber} — ${day.title}` : workoutDayId,
            startedAt: new Date().toISOString(),
            completed: false,
            exercises: {},
          };

        const existingEx = currentSession.exercises[exercise.id] ?? {
          exerciseId: exercise.id,
          sets: Array.from({ length: exercise.sets }, () => ({ completed: false })),
        };
        const nextSets = Array.from({ length: Math.max(exercise.sets, existingEx.sets.length) }, (_, idx) => {
          return existingEx.sets[idx] ? { ...existingEx.sets[idx] } : { completed: false };
        });

        nextSets[setIndex] = { ...nextSets[setIndex], [field]: value };

        return {
          ...prev,
          sessions: {
            ...prev.sessions,
            [sessionId]: {
              ...currentSession,
              exercises: {
                ...currentSession.exercises,
                [exercise.id]: {
                  ...existingEx,
                  sets: nextSets,
                },
              },
            },
          },
        };
      });
    },
    [persist],
  );

  const finishSession = useCallback(
    (isoDate: string, workoutDayId: string) => {
      const sessionId = `${isoDate}_${workoutDayId}`;
      persist((prev) => {
        const day = prev.program.days.find((d) => d.id === workoutDayId);
        const currentSession: SessionLog =
          prev.sessions[sessionId] ?? {
            id: sessionId,
            isoDate,
            workoutDayId,
            workoutTitle: day ? `روز ${day.dayNumber} — ${day.title}` : workoutDayId,
            startedAt: new Date().toISOString(),
            completed: false,
            exercises: {},
          };
        return {
          ...prev,
          sessions: {
            ...prev.sessions,
            [sessionId]: {
              ...currentSession,
              completed: true,
              finishedAt: new Date().toISOString(),
            },
          },
        };
      });
      stopRestTimer();
      showToast('جلسه‌ی تمرین با موفقیت ثبت شد!', 'success');
    },
    [persist, showToast, stopRestTimer],
  );

  const openVideoForExercise = useCallback((exercise: Exercise) => {
    setActiveVideoExercise(exercise);
  }, []);

  const closeVideoSheet = useCallback(() => {
    setActiveVideoExercise(null);
  }, []);

  const uploadExerciseVideo = useCallback(
    async (exerciseId: string, file: File) => {
      const meta = await saveExerciseVideo(exerciseId, file);
      setVideoMetas((prev) => ({ ...prev, [exerciseId]: meta }));
      showToast('ویدیو روی حافظه‌ی مرورگر ذخیره شد.', 'success');
    },
    [showToast],
  );

  const removeExerciseVideo = useCallback(
    async (exerciseId: string) => {
      await deleteExerciseVideo(exerciseId);
      setVideoMetas((prev) => {
        const next = { ...prev };
        delete next[exerciseId];
        return next;
      });
      showToast('ویدیوی محلی حذف شد.', 'info');
    },
    [showToast],
  );

  const wipeAllVideos = useCallback(async () => {
    await clearAllVideos();
    setVideoMetas({});
    showToast('همه‌ی ویدیوهای آفلاین پاک شدند.', 'warning');
  }, [showToast]);

  const importFullBackup = useCallback(
    async (incoming: StoredAppData) => {
      setData(incoming);
      await saveAppData(incoming);
      applyTheme(incoming.settings.accentHex, incoming.settings.colorMode ?? 'dark');
      showToast('پشتیبان با موفقیت بازیابی شد.', 'success');
    },
    [showToast],
  );

  const resetProgramProgress = useCallback(async () => {
    const fresh = createDefaultAppData();
    fresh.profile = dataRef.current.profile;
    fresh.settings = dataRef.current.settings;
    setData(fresh);
    await saveAppData(fresh);
    showToast('تاریخچه و تنظیمات هفتگی بازنشانی شد.', 'warning');
  }, [showToast]);

  const todayIso = getTodayIso();
  const todayWeekday = getIranWeekdayIndex();
  const todayWorkoutDayId = data.schedule[todayWeekday] ?? null;

  const value: AppContextValue = {
    ready,
    data,
    videoMetas,
    todayIso,
    todayWeekday,
    todayWorkoutDayId,
    toasts,
    restTimer,
    activeVideoExercise,
    showToast,
    dismissToast,
    updateProfile,
    addWeightEntry,
    updateSettings,
    patchUpdateMeta,
    setDaySchedule,
    replaceSchedule,
    ensureSession,
    toggleSetComplete,
    updateSetField,
    finishSession,
    openVideoForExercise,
    closeVideoSheet,
    uploadExerciseVideo,
    removeExerciseVideo,
    wipeAllVideos,
    startRestTimer,
    startExerciseTimer,
    adjustRestTimer,
    toggleRestTimerPause,
    stopRestTimer,
    importFullBackup,
    resetProgramProgress,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
