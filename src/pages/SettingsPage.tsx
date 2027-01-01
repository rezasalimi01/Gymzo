import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  HardDrive,
  Palette,
  RotateCcw,
  Settings,
  Smartphone,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ACCENT_PRESETS, normalizeHex } from '../lib/theme';
import {
  buildBackupPayload,
  estimateStorageUsage,
  parseBackupJson,
} from '../lib/storage';
import { formatBytes } from '../lib/jalali';
import type { FitnessGoal } from '../types/gym';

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
    const h = Number(heightCm) / 100;
    const w = Number(weightKg);
    if (!h || !w || h <= 0) return null;
    return w / (h * h);
  }, [heightCm, weightKg]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: name.trim() || 'ورزشکار',
      age: age ? Number(age) : undefined,
      heightCm: heightCm ? Number(heightCm) : undefined,
      weightKg: weightKg ? Number(weightKg) : undefined,
      goal,
    });
    showToast('مشخصات پروفایل ذخیره شد.', 'success');
  };

  const handleExport = () => {
    const payload = buildBackupPayload(data);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gymzo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('فایل پشتیبان دانلود شد.', 'success');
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
    <div className="space-y-4">
      <header className="pt-1">
        <h1 className="flex items-center gap-2 text-xl font-bold text-white">
          <Settings className="h-5 w-5 text-[var(--accent)]" />
          تنظیمات و پروفایل
        </h1>
        <p className="mt-1 text-xs text-[var(--muted)]">
          شخصی‌سازی رنگ اصلی، مشخصات بدنی، مدیریت فضای آفلاین و پشتیبان‌گیری.
        </p>
      </header>

      {/* Dynamic Accent Color Customizer */}
      <section className="glass-card space-y-3.5 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-white">
            <Palette className="h-4 w-4 text-[var(--accent)]" />
            رنگ اصلی رابط کاربری
          </h2>
          <span className="ltr num-en rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-[var(--text-2)]">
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
                  background: active ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.03)',
                  borderColor: active ? p.hex : 'rgba(255,255,255,0.08)',
                }}
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                  style={{ background: p.hex, color: '#090b07' }}
                >
                  {active && <Check className="h-4 w-4 stroke-[3]" />}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-white">{p.name}</div>
                  <div className="truncate text-[10px] text-[var(--muted)]">{p.swatchLabel}</div>
                </div>
              </button>
            );
          })}
        </div>

        <label className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-[var(--text-2)]">
          <span>انتخاب رنگ دلخواه</span>
          <input
            type="color"
            value={normalizeHex(data.settings.accentHex)}
            onChange={(e) => updateSettings({ accentHex: e.target.value })}
            aria-label="رنگ دلخواه"
            className="h-8 w-12 cursor-pointer rounded-lg border-0 bg-transparent"
          />
        </label>
      </section>

      {/* Profile Editor */}
      <section className="glass-card p-5">
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-white">
            <User className="h-4 w-4 text-[var(--accent)]" />
            مشخصات فردی
          </h2>
          {bmi && (
            <span className="num rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent)]">
              BMI: {bmi.toFixed(1)}
            </span>
          )}
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs text-[var(--muted)]">نام</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="نام شما"
              className="w-full rounded-2xl border border-white/12 bg-white/5 px-3.5 py-2.5 text-base text-white focus:border-[var(--accent)] focus:outline-none sm:text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block text-xs text-[var(--muted)]">سن</label>
              <input
                type="number"
                inputMode="numeric"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="num w-full rounded-2xl border border-white/12 bg-white/5 px-3 py-2.5 text-center text-base text-white focus:border-[var(--accent)] focus:outline-none sm:text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--muted)]">قد (cm)</label>
              <input
                type="number"
                inputMode="numeric"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="num w-full rounded-2xl border border-white/12 bg-white/5 px-3 py-2.5 text-center text-base text-white focus:border-[var(--accent)] focus:outline-none sm:text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--muted)]">وزن (kg)</label>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="num w-full rounded-2xl border border-white/12 bg-white/5 px-3 py-2.5 text-center text-base text-white focus:border-[var(--accent)] focus:outline-none sm:text-sm"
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
                    background: active ? 'var(--accent-soft-strong)' : 'rgba(255,255,255,0.03)',
                    borderColor: active ? 'var(--accent-border)' : 'rgba(255,255,255,0.08)',
                    color: active ? 'var(--accent)' : 'var(--text-2)',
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
        <h2 className="mb-1 text-sm font-bold text-white">تنظیمات اجرا در باشگاه</h2>
        {[
          {
            key: 'autoStartRestTimer' as const,
            label: 'شروع خودکار تایمر استراحت بعد از تیک ست',
          },
          {
            key: 'soundEnabled' as const,
            label: 'پخش صدای ملایم هنگام اتمام استراحت',
          },
          {
            key: 'vibrationEnabled' as const,
            label: 'لرزش لمسی کوتاه در موبایل',
          },
        ].map((item) => {
          const checked = data.settings[item.key];
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => updateSettings({ [item.key]: !checked })}
              className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/8 bg-white/[0.03] px-3.5 py-3 text-start text-xs text-[var(--text-2)] transition hover:bg-white/[0.06]"
            >
              <span>{item.label}</span>
              <span
                className="flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors"
                style={{ background: checked ? 'var(--accent)' : 'rgba(255,255,255,0.14)' }}
              >
                <span
                  className="h-5 w-5 rounded-full bg-[#090b07] shadow transition-transform"
                  style={{
                    transform: checked ? 'translateX(-20px)' : 'translateX(0)',
                  }}
                />
              </span>
            </button>
          );
        })}
      </section>

      {/* Offline Video Storage & Backup */}
      <section className="glass-card space-y-3.5 p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-white">
          <HardDrive className="h-4 w-4 text-[var(--accent)]" />
          حافظه‌ی آفلاین و پشتیبان‌گیری
        </h2>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-white/[0.04] p-3">
            <div className="text-[11px] text-[var(--muted)]">ویدیوهای ذخیره‌شده</div>
            <div className="num mt-1 text-base font-bold text-white">
              {videoCount} فایل ({formatBytes(videosTotalBytes)})
            </div>
          </div>
          <div className="rounded-2xl bg-white/[0.04] p-3">
            <div className="text-[11px] text-[var(--muted)]">وضعیت نگهداری</div>
            <div className="mt-1 text-xs font-bold text-[var(--accent)]">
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
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/6 px-4 py-3 text-xs font-bold text-white transition hover:bg-white/12"
          >
            <Download className="h-4 w-4 text-[var(--accent)]" />
            <span>دانلود پشتیبان (JSON)</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/6 px-4 py-3 text-xs font-bold text-white transition hover:bg-white/12"
          >
            <Upload className="h-4 w-4 text-[var(--accent)]" />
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
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-2 text-[11px] font-medium text-[var(--muted)] hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>بازنشانی تاریخچه</span>
          </button>
        </div>
      </section>

      {/* iPhone / Android PWA Install Tip */}
      <section className="glass-card-soft flex items-start gap-3 p-4 text-xs leading-relaxed text-[var(--text-2)]">
        <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
        <div>
          <div className="font-bold text-white">نصب روی گوشی (مخصوصاً آیفون)</div>
          <p className="mt-1 text-[11.5px] text-[var(--muted)]">
            در Safari آیفون دکمه‌ی Share را بزنید و گزینه‌ی «Add to Home Screen» را انتخاب کنید تا Gymzo تمام‌صفحه، سریع و با ماندگاری خیلی بهتر ویدیوهای آفلاین اجرا شود.
          </p>
        </div>
      </section>
    </div>
  );
}
