import { Calendar } from '@kashi-ui/react';
import { toISODate } from '@kashi-ui/persian';
import { parseIsoToDate } from '../lib/jalali';

interface PersianCalendarCardProps {
  selectedIso: string;
  onSelectIso: (iso: string) => void;
  highlightedDates?: Set<string>;
}

export function PersianCalendarCard({
  selectedIso,
  onSelectIso,
}: PersianCalendarCardProps) {
  const selectedDate = parseIsoToDate(selectedIso);

  return (
    <div className="gymzo-kashi-calendar glass-card p-4">
      <Calendar
        value={selectedDate}
        holidays
        onChange={(next) => {
          if (next instanceof Date && !Number.isNaN(next.getTime())) {
            onSelectIso(toISODate(next));
          }
        }}
        footer={
          <div className="mt-2 flex justify-end border-t border-[var(--line)] pt-2">
            <button
              type="button"
              onClick={() => onSelectIso(toISODate(new Date()))}
              className="rounded-full border px-3 py-1 text-xs font-bold transition hover:opacity-85"
              style={{
                background: 'var(--accent-soft)',
                borderColor: 'var(--accent-border)',
                color: 'var(--accent-text)',
              }}
            >
              رفتن به امروز
            </button>
          </div>
        }
      />
    </div>
  );
}
