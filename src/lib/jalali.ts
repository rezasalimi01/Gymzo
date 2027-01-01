import {
  formatJalali,
  toJalali,
  toISODate,
  toFaDigits,
  jalaliWeekday,
  JALALI_MONTHS,
  WEEKDAYS,
  WEEKDAYS_SHORT,
} from '@kashi-ui/persian';
import type { WeekdayIndex } from '../types/gym';

export {
  formatJalali,
  toJalali,
  toISODate,
  toFaDigits,
  JALALI_MONTHS,
  WEEKDAYS,
  WEEKDAYS_SHORT,
};

/** Returns Iranian weekday index: 0 = شنبه, 1 = یکشنبه, ..., 6 = جمعه */
export function getIranWeekdayIndex(date: Date = new Date()): WeekdayIndex {
  const jsDay = date.getDay(); // 0=Sun .. 6=Sat
  return ((jsDay + 1) % 7) as WeekdayIndex;
}

export function getTodayIso(): string {
  return toISODate(new Date());
}

export function parseIsoToDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function formatJalaliFull(dateOrIso: Date | string): string {
  const d = typeof dateOrIso === 'string' ? parseIsoToDate(dateOrIso) : dateOrIso;
  return formatJalali(d, { style: 'full' });
}

export function formatJalaliShort(dateOrIso: Date | string): string {
  const d = typeof dateOrIso === 'string' ? parseIsoToDate(dateOrIso) : dateOrIso;
  const j = toJalali(d);
  return `${j.jd} ${JALALI_MONTHS[j.jm - 1]}`;
}

export function formatJalaliNumeric(dateOrIso: Date | string): string {
  const d = typeof dateOrIso === 'string' ? parseIsoToDate(dateOrIso) : dateOrIso;
  return formatJalali(d);
}

/** Returns ISO dates (7 items) for the current Iranian week (شنبه..جمعه) */
export function getCurrentIranWeekDates(reference: Date = new Date()): Array<{
  weekdayIndex: WeekdayIndex;
  label: string;
  shortLabel: string;
  isoDate: string;
  jalaliDay: number;
  isToday: boolean;
}> {
  const todayIso = toISODate(reference);
  const currentIdx = getIranWeekdayIndex(reference);
  const saturday = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate() - currentIdx, 12);

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(saturday.getFullYear(), saturday.getMonth(), saturday.getDate() + i, 12);
    const isoDate = toISODate(d);
    const j = toJalali(d);
    return {
      weekdayIndex: i as WeekdayIndex,
      label: WEEKDAYS[i],
      shortLabel: WEEKDAYS_SHORT[i],
      isoDate,
      jalaliDay: j.jd,
      isToday: isoDate === todayIso,
    };
  });
}

export function getWeekdayName(idx: WeekdayIndex): string {
  return WEEKDAYS[idx] ?? '';
}

export function getJalaliDayInfo(date: Date): { day: number; monthName: string; weekdayIndex: WeekdayIndex } {
  const j = toJalali(date);
  return {
    day: j.jd,
    monthName: JALALI_MONTHS[j.jm - 1],
    weekdayIndex: jalaliWeekday(date) as WeekdayIndex,
  };
}

export function formatSecondsClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '۰ مگابایت';
  const mb = bytes / (1024 * 1024);
  if (mb < 1) {
    return `${(bytes / 1024).toFixed(0)} کیلوبایت`;
  }
  if (mb >= 1024) {
    return `${(mb / 1024).toFixed(2)} گیگابایت`;
  }
  return `${mb.toFixed(1)} مگابایت`;
}
