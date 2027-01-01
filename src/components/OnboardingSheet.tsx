import { useState } from 'react';
import { Dumbbell, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { FitnessGoal } from '../types/gym';
import { BottomSheet } from './ui/BottomSheet';

const GOALS: Array<{ id: FitnessGoal; label: string }> = [
  { id: 'muscle_gain', label: 'عضله‌سازی' },
  { id: 'knee_recovery', label: 'تقویت و ایمنی زانو' },
  { id: 'fat_loss', label: 'کاهش چربی' },
  { id: 'general_fitness', label: 'تناسب اندام' },
];

export function OnboardingSheet() {
  const { ready, data, updateProfile, showToast } = useApp();
  const [name, setName] = useState(data.profile.name || '');
  const [age, setAge] = useState(data.profile.age ? String(data.profile.age) : '');
  const [heightCm, setHeightCm] = useState(data.profile.heightCm ? String(data.profile.heightCm) : '');
  const [weightKg, setWeightKg] = useState(data.profile.weightKg ? String(data.profile.weightKg) : '');
  const [goal, setGoal] = useState<FitnessGoal>(data.profile.goal);

  const open = ready && !data.profile.onboardingCompleted;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: name.trim() || 'ورزشکار',
      age: age ? Number(age) : undefined,
      heightCm: heightCm ? Number(heightCm) : undefined,
      weightKg: weightKg ? Number(weightKg) : undefined,
      goal,
      onboardingCompleted: true,
    });
    showToast('خوش آمدید! پروفایل شما ذخیره شد.', 'success');
  };

  const handleSkip = () => {
    updateProfile({
      name: name.trim() || 'ورزشکار',
      onboardingCompleted: true,
    });
  };

  return (
    <BottomSheet
      open={open}
      onClose={handleSkip}
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSave} className="space-y-4 pt-2">
        <div className="flex flex-col items-center text-center">
          <div className="accent-glow-btn mb-3 flex h-14 w-14 items-center justify-center rounded-2xl">
            <Dumbbell className="h-7 w-7 stroke-[2.3]" />
          </div>
          <h2 className="text-xl font-bold text-white">به Gymzo خوش آمدید</h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
            مشخصات اولیه‌تان را وارد کنید؛ همه‌چیز به‌صورت آفلاین روی همین دستگاه ذخیره می‌شود و هر زمان قابل تغییر است.
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-2)]">
              نام شما
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثلاً رضا"
              className="w-full rounded-2xl border border-white/12 bg-white/5 px-4 py-3 text-base text-white placeholder:text-[var(--muted-2)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-2)]">
                سن
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={10}
                max={100}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="۲۵"
                className="num w-full rounded-2xl border border-white/12 bg-white/5 px-3 py-3 text-center text-base text-white placeholder:text-[var(--muted-2)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-2)]">
                قد (سانتی‌متر)
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={120}
                max={240}
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                placeholder="۱۷۸"
                className="num w-full rounded-2xl border border-white/12 bg-white/5 px-3 py-3 text-center text-base text-white placeholder:text-[var(--muted-2)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-2)]">
                وزن (کیلو)
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                min={30}
                max={250}
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="۷۵"
                className="num w-full rounded-2xl border border-white/12 bg-white/5 px-3 py-3 text-center text-base text-white placeholder:text-[var(--muted-2)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-2)]">
              هدف اصلی
            </label>
            <div className="grid grid-cols-2 gap-2">
              {GOALS.map((g) => {
                const active = goal === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGoal(g.id)}
                    className="rounded-2xl border px-3 py-2.5 text-xs font-medium transition"
                    style={{
                      background: active ? 'var(--accent-soft-strong)' : 'rgba(255,255,255,0.04)',
                      borderColor: active ? 'var(--accent-border)' : 'rgba(255,255,255,0.08)',
                      color: active ? 'var(--accent)' : 'var(--text-2)',
                    }}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <button
            type="submit"
            className="accent-glow-btn inline-flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold transition active:scale-[0.98]"
          >
            <Sparkles className="h-4 w-4" />
            <span>شروع با Gymzo</span>
          </button>
          <button
            type="button"
            onClick={handleSkip}
            className="py-2 text-xs text-[var(--muted)] transition hover:text-white"
          >
            فعلاً رد شدن
          </button>
        </div>
      </form>
    </BottomSheet>
  );
}
