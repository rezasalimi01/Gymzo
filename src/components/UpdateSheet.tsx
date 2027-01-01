import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import {
  ArrowDownToLine,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import { useApp } from './../context/AppContext';
import { BottomSheet } from './ui/BottomSheet';
import {
  APP_VERSION,
  BUNDLED_VERSION_INFO,
  compareSemver,
  fetchRemoteVersion,
  type VersionManifest,
  type VersionNoteType,
} from '../lib/version';

interface UpdateContextValue {
  currentVersion: string;
  availableUpdate: VersionManifest | null;
  currentChangelog: VersionManifest;
  checking: boolean;
  applying: boolean;
  hasUpdate: boolean;
  checkForUpdates: (options?: { manual?: boolean }) => Promise<void>;
  openUpdateSheet: () => void;
  openChangelogSheet: () => void;
}

const UpdateContext = createContext<UpdateContextValue | null>(null);

const NOTE_META: Record<
  VersionNoteType,
  { label: string; icon: typeof Sparkles; bg: string; color: string }
> = {
  new: {
    label: 'جدید',
    icon: Sparkles,
    bg: 'var(--accent-soft-strong)',
    color: 'var(--accent-text)',
  },
  improved: {
    label: 'بهبود',
    icon: Zap,
    bg: 'var(--info-soft)',
    color: 'var(--info)',
  },
  fix: {
    label: 'رفع خطا',
    icon: Wrench,
    bg: 'var(--warning-soft)',
    color: 'var(--warning-text)',
  },
};

export function UpdateProvider({ children }: { children: React.ReactNode }) {
  const { ready, data, patchUpdateMeta, showToast } = useApp();

  const swRegRef = useRef<ServiceWorkerRegistration | null>(null);
  const autoCheckedRef = useRef(false);
  const lastCheckAtRef = useRef(0);
  const reloadingRef = useRef(false);

  const [checking, setChecking] = useState(false);
  const [applying, setApplying] = useState(false);
  const [availableUpdate, setAvailableUpdate] = useState<VersionManifest | null>(null);
  const [currentChangelog, setCurrentChangelog] = useState<VersionManifest>(BUNDLED_VERSION_INFO);
  const [sheetMode, setSheetMode] = useState<'none' | 'update' | 'changelog'>('none');

  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        swRegRef.current = registration;
      }
    },
    onRegisterError() {
      // Ignore SW registration issues in dev or restricted browsers
    },
  });

  const dismissedVersion = data.updateMeta?.dismissedVersion;

  const checkForUpdates = useCallback(
    async ({ manual = false }: { manual?: boolean } = {}) => {
      if (checking) return;

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        if (manual) {
          showToast('برای بررسی نسخه‌ی جدید به اینترنت متصل شوید.', 'info');
        }
        return;
      }

      setChecking(true);
      lastCheckAtRef.current = Date.now();
      try {
        // Also ask the Service Worker to check silently when supported
        if (swRegRef.current) {
          void swRegRef.current.update().catch(() => {});
        }

        const remote = await fetchRemoteVersion();
        patchUpdateMeta({ lastCheckedAt: new Date().toISOString() });

        if (!remote) {
          if (manual) {
            showToast('دریافت اطلاعات نسخه ممکن نشد؛ بعداً دوباره تلاش کنید.', 'warning');
          }
          return;
        }

        const cmp = compareSemver(remote.version, APP_VERSION);
        if (cmp > 0) {
          setAvailableUpdate(remote);
          if (manual || dismissedVersion !== remote.version) {
            setSheetMode('update');
          }
          if (manual) {
            showToast(`نسخه‌ی جدید v${remote.version} آماده است!`, 'success');
          }
        } else {
          setCurrentChangelog(remote.notes.length > 0 ? remote : BUNDLED_VERSION_INFO);
          setAvailableUpdate(null);
          if (manual) {
            showToast(`شما از آخرین نسخه (v${APP_VERSION}) استفاده می‌کنید.`, 'success');
          }
        }
      } finally {
        setChecking(false);
      }
    },
    [checking, dismissedVersion, patchUpdateMeta, showToast],
  );

  // Silent check once after boot when online (production or preview)
  useEffect(() => {
    if (!ready || autoCheckedRef.current) return;
    autoCheckedRef.current = true;
    if (import.meta.env.DEV) return;
    const timer = window.setTimeout(() => {
      void checkForUpdates({ manual: false });
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [checkForUpdates, ready]);

  // Re-check when iOS PWA resumes from background or internet comes back (throttled to 3 min)
  useEffect(() => {
    if (!ready || import.meta.env.DEV) return;

    const triggerSilentCheck = () => {
      if (document.visibilityState !== 'visible') return;
      if (navigator.onLine === false) return;
      if (Date.now() - lastCheckAtRef.current < 3 * 60 * 1000) return;
      void checkForUpdates({ manual: false });
    };

    document.addEventListener('visibilitychange', triggerSilentCheck);
    window.addEventListener('online', triggerSilentCheck);
    return () => {
      document.removeEventListener('visibilitychange', triggerSilentCheck);
      window.removeEventListener('online', triggerSilentCheck);
    };
  }, [checkForUpdates, ready]);

  // Reload cleanly once if an updated Service Worker takes control silently
  useEffect(() => {
    if (import.meta.env.DEV || !('serviceWorker' in navigator)) return;
    const hadController = Boolean(navigator.serviceWorker.controller);

    const onControllerChange = () => {
      if (!hadController || reloadingRef.current) return;
      reloadingRef.current = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, []);

  // If the Service Worker already fetched a newer bundle in the background, surface the prompt
  useEffect(() => {
    if (!ready || !needRefresh || sheetMode === 'update') return;
    if (!availableUpdate && dismissedVersion === `sw-${APP_VERSION}`) return;
    setSheetMode('update');
  }, [availableUpdate, dismissedVersion, needRefresh, ready, sheetMode]);

  const handleDismiss = useCallback(() => {
    if (sheetMode === 'update') {
      const target = availableUpdate?.version ?? `sw-${APP_VERSION}`;
      patchUpdateMeta({ dismissedVersion: target });
    }
    setSheetMode('none');
  }, [availableUpdate?.version, patchUpdateMeta, sheetMode]);

  const handleApplyUpdate = useCallback(async () => {
    setApplying(true);
    try {
      // Clear dismissed flag so future versions notify normally
      patchUpdateMeta({ dismissedVersion: undefined });

      if (needRefresh) {
        reloadingRef.current = true;
        await updateServiceWorker(true);
        return;
      }

      if (swRegRef.current) {
        await swRegRef.current.update().catch(() => {});
        if (swRegRef.current.waiting) {
          reloadingRef.current = true;
          await updateServiceWorker(true);
          return;
        }
      }

      // Safely clear static asset caches ONLY (never touches IndexedDB or localStorage user data)
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }

      reloadingRef.current = true;
      window.location.reload();
    } catch {
      window.location.reload();
    }
  }, [needRefresh, patchUpdateMeta, updateServiceWorker]);

  const hasUpdate = Boolean(availableUpdate) || needRefresh;
  const activeManifest =
    sheetMode === 'update'
      ? (availableUpdate ?? {
          version: 'جدید',
          title: 'نسخه‌ی جدید GymZo آماده است',
          notes: [
            { type: 'improved', text: 'فایل‌های جدید برنامه دریافت شد و آماده‌ی فعال‌سازی است.' },
          ],
        })
      : currentChangelog;

  const value: UpdateContextValue = {
    currentVersion: APP_VERSION,
    availableUpdate,
    currentChangelog,
    checking,
    applying,
    hasUpdate,
    checkForUpdates,
    openUpdateSheet: () => setSheetMode('update'),
    openChangelogSheet: () => setSheetMode('changelog'),
  };

  return (
    <UpdateContext.Provider value={value}>
      {children}

      <BottomSheet
        open={sheetMode !== 'none'}
        onClose={handleDismiss}
        title={
          sheetMode === 'update'
            ? 'نسخه‌ی جدید آماده است'
            : `تغییرات نسخه‌ی v${APP_VERSION}`
        }
        subtitle={
          sheetMode === 'update'
            ? `ارتقا از v${APP_VERSION} به v${activeManifest.version}`
            : activeManifest.title || 'خلاصه‌ی قابلیت‌ها و اصلاحات'
        }
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4 pt-1">
          {/* Version Pill Header */}
          <div className="glass-card-soft flex items-center justify-between gap-3 p-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                style={{
                  background: sheetMode === 'update' ? 'var(--accent)' : 'var(--accent-soft)',
                  color: sheetMode === 'update' ? 'var(--on-accent)' : 'var(--accent-text)',
                }}
              >
                {sheetMode === 'update' ? (
                  <ArrowDownToLine className="h-5 w-5" />
                ) : (
                  <CheckCircle2 className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-[var(--text)]">
                  {activeManifest.title || `GymZo v${activeManifest.version}`}
                </div>
                {activeManifest.releasedAt && (
                  <div className="mt-0.5 text-[11px] text-[var(--muted)]">
                    تاریخ انتشار: {activeManifest.releasedAt}
                  </div>
                )}
              </div>
            </div>
            <span
              className="ltr num-en shrink-0 rounded-full px-3 pt-1.5 pb-1 text-[11px] font-bold leading-none"
              style={{
                background: 'var(--accent-soft-strong)',
                color: 'var(--accent-text)',
              }}
            >
              {activeManifest.version === 'جدید' ? 'جدید' : `v${activeManifest.version}`}
            </span>
          </div>

          {/* Release Notes */}
          {activeManifest.notes.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold text-[var(--text-2)]">تغییرات این نسخه</div>
              <ul className="space-y-2">
                {activeManifest.notes.map((note, idx) => {
                  const meta = NOTE_META[note.type];
                  const NoteIcon = meta.icon;
                  return (
                    <li
                      key={`${note.type}-${idx}`}
                      className="flex items-start gap-2.5 rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-2.5 text-xs leading-relaxed text-[var(--text-2)]"
                    >
                      <span
                        className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold leading-none"
                        style={{ background: meta.bg, color: meta.color }}
                      >
                        <NoteIcon className="h-2.5 w-2.5" />
                        {meta.label}
                      </span>
                      <span className="min-w-0 flex-1">{note.text}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Data preservation guarantee */}
          {sheetMode === 'update' && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-3 text-xs leading-relaxed text-[var(--text-2)]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-text)]" />
              <span>
                تمام اطلاعات پروفایل، سوابق تمرین، تنظیمات و ویدیوهای آفلاین شما بدون تغییر حفظ می‌شوند.
              </span>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col gap-2 pt-1">
            {sheetMode === 'update' ? (
              <>
                <button
                  type="button"
                  disabled={applying}
                  onClick={() => void handleApplyUpdate()}
                  className="accent-glow-btn inline-flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold transition active:scale-[0.98] disabled:opacity-70"
                >
                  <RefreshCw className={`h-4 w-4 ${applying ? 'animate-spin' : ''}`} />
                  <span>{applying ? 'در حال به‌روزرسانی…' : 'به‌روزرسانی الان'}</span>
                </button>
                <div className="flex items-center justify-center gap-4 pt-1">
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="py-1.5 text-xs text-[var(--muted)] transition hover:text-[var(--text)]"
                  >
                    بعداً یادآوری کن
                  </button>
                  {activeManifest.releaseUrl && (
                    <a
                      href={activeManifest.releaseUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 py-1.5 text-xs font-medium text-[var(--accent-text)] hover:underline"
                    >
                      <span>مشاهده در گیتهاب</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </>
            ) : (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setSheetMode('none')}
                  className="gymzo-chip-btn w-full rounded-full py-3 text-xs font-bold"
                >
                  بستن
                </button>
                {activeManifest.releaseUrl && (
                  <a
                    href={activeManifest.releaseUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-[var(--accent-text)] hover:underline"
                  >
                    <span>همه‌ی نسخه‌ها در گیتهاب</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </BottomSheet>
    </UpdateContext.Provider>
  );
}

export function useAppUpdater(): UpdateContextValue {
  const ctx = useContext(UpdateContext);
  if (!ctx) throw new Error('useAppUpdater must be used inside UpdateProvider');
  return ctx;
}
