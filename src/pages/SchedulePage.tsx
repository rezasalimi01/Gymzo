import { motion } from 'framer-motion';
import { CalendarDays, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEFAULT_SCHEDULE } from '../data/defaultProgram';
import { WEEKDAYS } from '../lib/jalali';
import type { WeekdayIndex } from '../types/gym';

export function SchedulePage() {
  const { data, todayWeekday, setDaySchedule, replaceSchedule } = useApp();

  return (
    <div className="space-y-4">
      <header className="flex items-start justify-between gap-3 pt-1">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-[var(--text)]">
            <CalendarDays className="h-5 w-5 text-[var(--accent-text)]" />
            برنامه‌ی هفتگی
          </h1>
          <p className="mt-1 text-xs text-[var(--muted)]">
            مشخص کنید هر روز هفته کدام روز تمرینی تکرار شود.
          </p>
        </div>

        <button
          type="button"
          onClick={() => replaceSchedule({ ...DEFAULT_SCHEDULE })}
          className="gymzo-chip-btn inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>چیدمان پیش‌فرض</span>
        </button>
      </header>

      <div className="space-y-2.5">
        {WEEKDAYS.map((dayName, idx) => {
          const weekdayIdx = idx as WeekdayIndex;
          const isToday = weekdayIdx === todayWeekday;
          const assignedId = data.schedule[weekdayIdx];
          const assignedDay = data.program.days.find((d) => d.id === assignedId);

          return (
            <motion.div
              key={dayName}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.03 }}
              className="glass-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              style={{
                borderColor: isToday ? 'var(--accent-border)' : 'var(--line)',
              }}
            >
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-xs font-bold"
                  style={{
                    background: isToday ? 'var(--accent)' : 'var(--surface-input)',
                    color: isToday ? 'var(--on-accent)' : 'var(--text-2)',
                  }}
                >
                  {dayName.slice(0, 2)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[var(--text)]">{dayName}</span>
                    {isToday && (
                      <span
                        className="rounded-full px-2.5 py-1 text-[10px] font-bold leading-none"
                        style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                      >
                        امروز
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                    {assignedDay ? assignedDay.focus : 'استراحت مطلق و بازسازی'}
                  </p>
                </div>
              </div>

              <select
                value={assignedId ?? ''}
                onChange={(e) => setDaySchedule(weekdayIdx, e.target.value || null)}
                aria-label={`انتخاب تمرین برای ${dayName}`}
                className="gymzo-select w-full rounded-2xl px-3.5 py-2.5 text-base font-medium focus:border-[var(--accent-text)] focus:outline-none sm:w-56 sm:text-xs"
              >
                <option value="">استراحت کامل</option>
                {data.program.days.map((d) => (
                  <option key={d.id} value={d.id}>
                    روز {d.dayNumber} — {d.title}
                  </option>
                ))}
              </select>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
