import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDownToLine,
  Check,
  Download,
  HardDrive,
  Moon,
  Palette,
  RefreshCw,
  RotateCcw,
  Settings,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAppUpdater } from '../components/UpdateSheet';
import { ACCENT_PRESETS, getContrastText, normalizeHex } from '../lib/theme';
import {
  buildBackupFilename,
  buildBackupPayload,
  estimateStorageUsage,
  parseBackupJson,
} from '../lib/storage';
import { formatBytes } from '../lib/jalali';
import { PageHeader } from '../components/ui/PageHeader';
import { parseSafeDecimal, parseSafeInt, sanitizeDecimalInput, sanitizeIntegerInput } from '../lib/numbers';
import type { ColorMode, FitnessGoal } from '../types/gym';

const GOALS: Array<{ id: FitnessGoal; label: string }> = [
  { id: 'muscle_gain', label: 'عضله‌سازی' },
  { id: 'knee_recovery', label: 'ایمنی زانو' },
  { id: 'fat_loss', label: 'کاهش چربی' },
  { id: 'general_fitness', label: 'تناسب اندام' },
];

export function SettingsPage() {
  const {
    data,
    videoMetas,
    updateProfile,
    updateSettings,
    wipeAllVideos,
    importFullBackup,
    resetProgramProgress,
    showToast,
  } = useApp();
  const {
    currentVersion,
    availableUpdate,
    hasUpdate,
    checking,
    checkForUpdates,
    openUpdateSheet,
    openChangelogSheet,
  } = useAppUpdater();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(data.profile.name);
  const [age, setAge] = useState(data.profile.age ? String(data.profile.age) : '');
  const [heightCm, setHeightCm] = useState(data.profile.heightCm ? String(data.profile.heightCm) : '');
  const [weightKg, setWeightKg] = useState(data.profile.weightKg ? String(data.profile.weightKg) : '');
  const [goal, setGoal] = useState<FitnessGoal>(data.profile.goal);

  const [storageInfo, setStorageInfo] = useState({ usageBytes: 0, quotaBytes: 0, persisted: false });

  useEffect(() => {
    void estimateStorageUsage().then(setStorageInfo);
  }, [videoMetas]);

  const videosTotalBytes = useMemo(
    () => Object.values(videoMetas).reduce((acc, m) => acc + m.sizeBytes, 0),
    [videoMetas],
  );
  const videoCount = Object.keys(videoMetas).length;

  const bmi = useMemo(() => {
    const hCm = parseSafeDecimal(heightCm);
    const w = parseSafeDecimal(weightKg);
    if (!hCm || !w || hCm <= 0 || w <= 0) return null;
    const h = hCm / 100;
    return w / (h * h);
  }, [heightCm, weightKg]);

  const colorMode: ColorMode = data.settings.colorMode ?? 'dark';

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAge = sanitizeIntegerInput(age);
    const cleanHeight = sanitizeIntegerInput(heightCm);
    const cleanWeight = sanitizeDecimalInput(weightKg);
    const parsedAge = parseSafeInt(cleanAge);
    const parsedHeight = parseSafeInt(cleanHeight);
    const parsedWeight = parseSafeDecimal(cleanWeight);

    setAge(cleanAge);
    setHeightCm(cleanHeight);
    setWeightKg(cleanWeight);

    updateProfile({
      name: name.trim() || 'ورزشکار',
      age: parsedAge !== undefined && parsedAge >= 10 && parsedAge <= 120 ? parsedAge : undefined,
      heightCm: parsedHeight !== undefined && parsedHeight >= 100 && parsedHeight <= 250 ? parsedHeight : undefined,
      weightKg: parsedWeight !== undefined && parsedWeight >= 20 && parsedWeight <= 300 ? parsedWeight : undefined,
      goal,
    });
    showToast('مشخصات پروفایل ذخیره شد.', 'success');
  };

  const handleExport = () => {
    const now = new Date();
    const payload = buildBackupPayload(data);
    const filename = buildBackupFilename(now);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`پشتیبان با نام ${filename} دانلود شد.`, 'success');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseBackupJson(text);
      await importFullBackup(parsed);
      setName(parsed.profile.name);
      setAge(parsed.profile.age ? String(parsed.profile.age) : '');
      setHeightCm(parsed.profile.heightCm ? String(parsed.profile.heightCm) : '');
      setWeightKg(parsed.profile.weightKg ? String(parsed.profile.weightKg) : '');
      setGoal(parsed.profile.goal);
    } catch {
      showToast('فایل پشتیبان نامعتبر است.', 'danger');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Settings}
        title="تنظیمات"
        subtitle="ظاهر، پروفایل و پشتیبان‌گیری"
        badge={
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 pt-1.5 pb-1 text-[11px] font-bold leading-none"
            style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            آفلاین
          </span>
        }
      />

      {/* Theme Mode (Dark / Light) + Dynamic Accent Color */}
      <section className="glass-card space-y-4 p-5">
        <div className="space-y-2.5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--text)]">
            {colorMode === 'dark' ? (
              <Moon className="h-4 w-4 text-[var(--accent-text)]" />
            ) : (
              <Sun className="h-4 w-4 text-[var(--accent-text)]" />
            )}
            حالت نمایش (تیره / روشن)
          </h2>

          <div className="relative grid grid-cols-2 gap-1 rounded-2xl border border-[var(--line)] bg-[var(--surface-input)] p-1">
            {(
              [
                { id: 'dark' as ColorMode, label: 'تیره (پیش‌فرض)', icon: Moon },
                { id: 'light' as ColorMode, label: 'روشن', icon: Sun },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = colorMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateSettings({ colorMode: opt.id })}
                  className="relative flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-colors"
                  style={{ color: active ? 'var(--on-accent)' : 'var(--text-2)' }}
                >
                  {active && (
                    <motion.span
                      layoutId="color-mode-pill"
                      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                      className="accent-glow-btn absolute inset-0 rounded-xl"
                    />
                  )}
                  <Icon className="relative z-10 h-4 w-4" />
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-[var(--line)] pt-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--text)]">
              <Palette className="h-4 w-4 text-[var(--accent-text)]" />
              رنگ اصلی رابط کاربری
            </h2>
            <span className="ltr num-en rounded-full border border-[var(--line)] bg-[var(--surface-input)] px-3 py-1 text-[11px] leading-none text-[var(--text-2)]">
              {normalizeHex(data.settings.accentHex)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {ACCENT_PRESETS.map((p) => {
              const active = normalizeHex(data.settings.accentHex) === normalizeHex(p.hex);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => updateSettings({ accentHex: p.hex })}
                  className="flex items-center gap-2.5 rounded-2xl border p-2.5 text-start transition active:scale-95"
                  style={{
                    background: active ? 'var(--surface-hover)' : 'var(--surface-soft)',
                    borderColor: active ? 'var(--accent-text)' : 'var(--line)',
                  }}
                >
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full shadow-sm"
                    style={{ background: p.hex, color: getContrastText(p.hex) }}
                  >
                    {active && <Check className="h-4 w-4 stroke-[3]" />}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-[var(--text)]">{p.name}</div>
                    <div className="truncate text-[10px] text-[var(--muted)]">{p.swatchLabel}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <label className="mt-2.5 flex items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] px-3.5 py-2.5 text-xs text-[var(--text-2)]">
            <span>انتخاب رنگ دلخواه</span>
            <input
              type="color"
              value={normalizeHex(data.settings.accentHex)}
              onChange={(e) => updateSettings({ accentHex: e.target.value })}
              aria-label="رنگ دلخواه"
              className="h-8 w-12 cursor-pointer rounded-lg border-0 bg-transparent"
            />
          </label>
        </div>
      </section>

      {/* Profile Editor */}
      <section className="glass-card p-5">
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--text)]">
            <User className="h-4 w-4 text-[var(--accent-text)]" />
            مشخصات فردی
          </h2>
          {bmi && (
            <span
              className="num rounded-full px-3 py-1 text-[11px] font-bold leading-none"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
            >
              BMI: {bmi.toFixed(1)}
            </span>
          )}
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-3">
          <div>
            <label className="mb-1.5 block text-xs text-[var(--muted)]">نام</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="نام شما"
              className="gymzo-input w-full rounded-2xl px-3.5 py-2.5 text-base sm:text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1.5 block text-xs text-[var(--muted)]">سن</label>
              <input
                type="text"
                inputMode="numeric"
                dir="ltr"
                autoComplete="off"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                onBlur={(e) => setAge(sanitizeIntegerInput(e.target.value))}
                className="gymzo-input num w-full rounded-2xl px-3 py-2.5 text-center text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[var(--muted)]">قد (cm)</label>
              <input
                type="text"
                inputMode="numeric"
                dir="ltr"
                autoComplete="off"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                onBlur={(e) => setHeightCm(sanitizeIntegerInput(e.target.value))}
                className="gymzo-input num w-full rounded-2xl px-3 py-2.5 text-center text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[var(--muted)]">وزن (kg)</label>
              <input
                type="text"
                inputMode="decimal"
                dir="ltr"
                autoComplete="off"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                onBlur={(e) => setWeightKg(sanitizeDecimalInput(e.target.value))}
                className="gymzo-input num w-full rounded-2xl px-3 py-2.5 text-center text-base sm:text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {GOALS.map((g) => {
              const active = goal === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGoal(g.id)}
                  className="rounded-xl border px-2.5 py-2 text-xs font-medium transition"
                  style={{
                    background: active ? 'var(--accent-soft-strong)' : 'var(--surface-soft)',
                    borderColor: active ? 'var(--accent-border)' : 'var(--line)',
                    color: active ? 'var(--accent-text)' : 'var(--text-2)',
                  }}
                >
                  {g.label}
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            className="accent-glow-btn w-full rounded-full py-3 text-xs font-bold transition active:scale-[0.98]"
          >
            ذخیره‌ی مشخصات
          </button>
        </form>
      </section>

      {/* Workout Toggles */}
      <section className="glass-card space-y-2.5 p-5">
        <h2 className="mb-2 text-sm font-bold text-[var(--text)]">تنظیمات اجرا در باشگاه</h2>
        {[
          {
            key: 'autoStartExerciseTimer' as const,
            label: 'شروع خودکار تایمر برای حرکت‌های زمان‌دار',
            toastLabel: 'تایمر خودکار حرکت‌های زمان‌دار',
          },
          {
            key: 'autoStartRestTimer' as const,
            label: 'شروع خودکار تایمر استراحت بعد از تیک ست',
            toastLabel: 'تایمر خودکار استراحت',
          },
          {
            key: 'soundEnabled' as const,
            label: 'پخش صدای ملایم هنگام اتمام تایمر',
            toastLabel: 'صدای اعلان تایمر',
          },
          {
            key: 'vibrationEnabled' as const,
            label: 'لرزش لمسی کوتاه در موبایل',
            toastLabel: 'لرزش لمسی',
          },
        ].map((item) => {
          const checked = Boolean(data.settings[item.key] ?? (item.key === 'autoStartExerciseTimer'));
          return (
            <button
              key={item.key}
              type="button"
              role="switch"
              aria-checked={checked}
              onClick={() => {
                const next = !checked;
                updateSettings({ [item.key]: next });
                showToast(
                  `${item.toastLabel} ${next ? 'فعال شد.' : 'غیرفعال شد.'}`,
                  next ? 'success' : 'info',
                );
              }}
              className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] px-3.5 py-3 text-start text-xs text-[var(--text-2)] transition hover:bg-[var(--surface-hover)]"
            >
              <span>{item.label}</span>
              <span
                dir="ltr"
                className="flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors"
                style={{ background: checked ? 'var(--accent)' : 'var(--bar-muted)' }}
              >
                <span
                  className="h-5 w-5 rounded-full shadow transition-transform duration-200"
                  style={{
                    background: checked ? 'var(--on-accent)' : 'var(--bg-elevated)',
                    transform: checked ? 'translateX(20px)' : 'translateX(0)',
                  }}
                />
              </span>
            </button>
          );
        })}
      </section>

      {/* Offline Video Storage & Backup */}
      <section className="glass-card space-y-3.5 p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--text)]">
          <HardDrive className="h-4 w-4 text-[var(--accent-text)]" />
          حافظه‌ی آفلاین و پشتیبان‌گیری
        </h2>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-[var(--surface-soft)] p-3">
            <div className="text-[11px] text-[var(--muted)]">ویدیوهای ذخیره‌شده</div>
            <div className="num mt-1 text-xs font-bold text-[var(--text)] sm:text-base">
              {videoCount} فایل ({formatBytes(videosTotalBytes)})
            </div>
          </div>
          <div className="rounded-2xl bg-[var(--surface-soft)] p-3">
            <div className="text-[11px] text-[var(--muted)]">وضعیت نگهداری</div>
            <div className="mt-1 text-xs font-bold text-[var(--accent-text)]">
              {storageInfo.persisted ? 'پایدار (محافظت‌شده)' : 'عادی مرورگر'}
            </div>
            {storageInfo.quotaBytes > 0 && (
              <div className="num mt-0.5 text-[10px] text-[var(--muted)]">
                مصرف کل: {formatBytes(storageInfo.usageBytes)}
              </div>
            )}
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={handleImport}
        />

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleExport}
            className="gymzo-chip-btn inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold"
          >
            <Download className="h-4 w-4 text-[var(--accent-text)]" />
            <span>دانلود پشتیبان (JSON)</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="gymzo-chip-btn inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold"
          >
            <Upload className="h-4 w-4 text-[var(--accent-text)]" />
            <span>بازیابی پشتیبان</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {videoCount > 0 && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('همه‌ی ویدیوهای آفلاین از حافظه‌ی مرورگر حذف شوند؟')) {
                  void wipeAllVideos();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3.5 py-2 text-[11px] font-medium text-[var(--danger)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>حذف همه‌ی ویدیوهای آفلاین</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (window.confirm('سابقه‌ی جلسات و چیدمان هفته بازنشانی شود؟')) {
                void resetProgramProgress();
              }
            }}
            className="gymzo-chip-btn inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] font-medium"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>بازنشانی تاریخچه</span>
          </button>
        </div>
      </section>

      {/* Version & Updates */}
      <section className="glass-card space-y-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--text)]">
            <Sparkles className="h-4 w-4 text-[var(--accent-text)]" />
            نسخه و به‌روزرسانی
          </h2>
          <span className="ltr num-en rounded-full border border-[var(--line)] bg-[var(--surface-input)] px-3 pt-1.5 pb-1 text-[11px] font-bold leading-none text-[var(--text-2)]">
            v{currentVersion}
          </span>
        </div>

        {hasUpdate && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3.5">
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--text)]">
                {availableUpdate
                  ? `نسخه‌ی جدید v${availableUpdate.version} آماده است`
                  : 'نسخه‌ی جدیدی آماده نصب است'}
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--text-2)]">
                تمام داده‌ها و ویدیوهای آفلاین حفظ می‌شوند.
              </p>
            </div>
            <button
              type="button"
              onClick={openUpdateSheet}
              className="accent-glow-btn inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition active:scale-95"
            >
              <ArrowDownToLine className="h-3.5 w-3.5" />
              <span>آپدیت</span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            disabled={checking}
            onClick={() => void checkForUpdates({ manual: true })}
            className="gymzo-chip-btn inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 text-[var(--accent-text)] ${checking ? 'animate-spin' : ''}`} />
            <span>{checking ? 'در حال بررسی…' : 'بررسی نسخه‌ی جدید'}</span>
          </button>
          <button
            type="button"
            onClick={openChangelogSheet}
            className="gymzo-chip-btn inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold"
          >
            <Sparkles className="h-4 w-4 text-[var(--accent-text)]" />
            <span>تغییرات این نسخه</span>
          </button>
        </div>
      </section>

      {/* iPhone / Android PWA Install Tip */}
      <section className="glass-card-soft flex items-start gap-3 p-4 text-xs leading-relaxed text-[var(--text-2)]">
        <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-text)]" />
        <div>
          <div className="font-bold text-[var(--text)]">نصب روی گوشی (مخصوصاً آیفون)</div>
          <p className="mt-1 text-[11.5px] text-[var(--muted)]">
            در Safari آیفون دکمه‌ی Share را بزنید و گزینه‌ی «Add to Home Screen» را انتخاب کنید تا GymZo تمام‌صفحه، سریع و با ماندگاری خیلی بهتر ویدیوهای آفلاین اجرا شود.
          </p>
        </div>
      </section>
    </div>
  );
}
