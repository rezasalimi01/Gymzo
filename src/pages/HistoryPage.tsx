import { useMemo, useState } from 'react';
import { CheckCircle2, History, Plus, Scale } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PersianCalendarCard } from '../components/PersianCalendarCard';
import { MiniBarChart } from '../components/ui/MiniBarChart';
import { PageHeader } from '../components/ui/PageHeader';
import { formatJalaliFull, formatJalaliShort } from '../lib/jalali';
import { parseSafeDecimal, sanitizeDecimalInput } from '../lib/numbers';

export function HistoryPage() {
  const { data, todayIso, addWeightEntry, showToast } = useApp();
  const [selectedIso, setSelectedIso] = useState(todayIso);
  const [newWeight, setNewWeight] = useState(data.profile.weightKg ? String(data.profile.weightKg) : '');

  const allSessions = useMemo(
    () => Object.values(data.sessions).sort((a, b) => b.isoDate.localeCompare(a.isoDate)),
    [data.sessions],
  );

  const selectedDaySessions = useMemo(
    () => allSessions.filter((s) => s.isoDate === selectedIso),
    [allSessions, selectedIso],
  );

  const highlightedDates = useMemo(
    () => new Set(allSessions.filter((s) => s.completed).map((s) => s.isoDate)),
    [allSessions],
  );

  const weightValues = useMemo(
    () => data.weightHistory.slice(-7).map((w) => w.weightKg),
    [data.weightHistory],
  );

  const handleAddWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseSafeDecimal(newWeight);
    if (num === undefined || num <= 20 || num >= 300) {
      showToast('لطفاً وزن معتبری بین ۲۰ تا ۳۰۰ کیلوگرم وارد کنید.', 'warning');
      return;
    }
    setNewWeight(sanitizeDecimalInput(newWeight));
    addWeightEntry(num, selectedIso);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        icon={History}
        title="تاریخچه و تقویم"
        subtitle="جلسات ثبت‌شده و روند وزن"
        badge={
          allSessions.length > 0 ? (
            <span className="num inline-flex items-center rounded-full bg-[var(--surface-input)] px-2.5 pt-1.5 pb-1 text-[11px] font-bold leading-none text-[var(--text-2)]">
              {allSessions.length} جلسه
            </span>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <PersianCalendarCard
          selectedIso={selectedIso}
          onSelectIso={setSelectedIso}
          highlightedDates={highlightedDates}
        />

        <div className="space-y-4">
          <section className="glass-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-[var(--text)]">
                {formatJalaliFull(selectedIso)}
              </h2>
              <span className="num rounded-full bg-[var(--surface-input)] px-3 py-1 text-[11px] leading-none text-[var(--muted)]">
                {selectedDaySessions.length} جلسه
              </span>
            </div>

            {selectedDaySessions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--line-strong)] py-6 text-center text-xs text-[var(--muted)]">
                برای این تاریخ جلسه‌ای ثبت نشده است.
              </div>
            ) : (
              <div className="space-y-2.5">
                {selectedDaySessions.map((sess) => {
                  const setsDone = Object.values(sess.exercises).reduce(
                    (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
                    0,
                  );
                  return (
                    <div
                      key={sess.id}
                      className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[var(--text)]">{sess.workoutTitle}</span>
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold leading-none"
                          style={{
                            background: sess.completed ? 'var(--accent-soft-strong)' : 'var(--surface-hover)',
                            color: sess.completed ? 'var(--accent-text)' : 'var(--muted)',
                          }}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {sess.completed ? 'کامل شده' : 'نیمه‌تمام'}
                        </span>
                      </div>
                      <p className="num mt-1 text-xs text-[var(--muted)]">
                        {setsDone} ست تیک‌خورده ثبت شد
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="glass-card p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-[var(--accent-text)]" />
                <h2 className="text-sm font-bold text-[var(--text)]">ثبت و روند وزن</h2>
              </div>
              {weightValues.length > 0 && (
                <MiniBarChart values={weightValues} activeIndex={weightValues.length - 1} height={32} />
              )}
            </div>

            <form onSubmit={handleAddWeight} className="flex gap-2">
              <input
                type="text"
                inputMode="decimal"
                dir="ltr"
                autoComplete="off"
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
                onBlur={(e) => setNewWeight(sanitizeDecimalInput(e.target.value))}
                placeholder="وزن (کیلوگرم)"
                className="gymzo-input num flex-1 rounded-2xl px-3.5 py-2.5 text-base sm:text-sm"
              />
              <button
                type="submit"
                className="accent-glow-btn inline-flex shrink-0 items-center gap-1 rounded-2xl px-4 py-2.5 text-xs font-bold transition active:scale-95"
              >
                <Plus className="h-4 w-4" />
                ثبت
              </button>
            </form>

            {data.weightHistory.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {data.weightHistory.slice(-5).reverse().map((w) => (
                  <span
                    key={w.id}
                    className="num rounded-full border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-1 text-[11px] text-[var(--text-2)]"
                  >
                    {formatJalaliShort(w.isoDate)}: <b className="text-[var(--text)]">{w.weightKg}</b> kg
                  </span>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {allSessions.length > 0 && (
        <section className="glass-card p-4">
          <h2 className="mb-3 text-sm font-bold text-[var(--text)]">آخرین جلسات ثبت‌شده</h2>
          <div className="space-y-2">
            {allSessions.slice(0, 10).map((sess) => {
              const setsDone = Object.values(sess.exercises).reduce(
                (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
                0,
              );
              return (
                <button
                  key={sess.id}
                  type="button"
                  onClick={() => setSelectedIso(sess.isoDate)}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] px-3.5 py-2.5 text-start transition hover:bg-[var(--surface-hover)]"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-[var(--text)]">{sess.workoutTitle}</div>
                    <div className="mt-0.5 text-[11px] text-[var(--muted)]">
                      {formatJalaliShort(sess.isoDate)}
                    </div>
                  </div>
                  <span className="num shrink-0 rounded-full bg-[var(--surface-input)] px-2.5 py-1 text-[11px] font-bold text-[var(--accent-text)]">
                    {setsDone} ست
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
