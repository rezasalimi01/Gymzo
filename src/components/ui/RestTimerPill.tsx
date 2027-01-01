import { AnimatePresence, motion } from 'framer-motion';
import { Flame, Minus, Pause, Play, Plus, Timer, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatSecondsClock } from '../../lib/jalali';

export function RestTimerPill() {
  const { restTimer, adjustRestTimer, toggleRestTimerPause, stopRestTimer } = useApp();

  const progress =
    restTimer.totalSeconds > 0
      ? (restTimer.remainingSeconds / restTimer.totalSeconds) * 100
      : 0;
  const isExercise = restTimer.kind === 'exercise';

  return (
    <AnimatePresence>
      {restTimer.active && (
        <motion.div
          initial={{ y: -24, opacity: 0, scale: 0.96 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -24, opacity: 0, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 360, damping: 30 }}
          className="pointer-events-none fixed inset-x-0 top-0 z-40 mx-auto w-full max-w-md px-3 pt-safe-pill"
        >
          <div className="glass-nav pointer-events-auto relative overflow-hidden rounded-[22px] px-3.5 py-2.5">
            {/* Animated progress fill */}
            <div
              className="absolute inset-y-0 start-0 transition-all duration-700 ease-linear"
              style={{
                width: `${progress}%`,
                background: 'var(--accent-soft-strong)',
              }}
            />

            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                  style={{ background: 'var(--accent)', color: 'var(--on-accent)' }}
                >
                  {isExercise ? <Flame className="h-4 w-4" /> : <Timer className="h-4 w-4" />}
                </div>
                <div className="min-w-0">
                  <div className="num text-end text-lg font-bold leading-none text-[var(--text)] ltr">
                    {formatSecondsClock(restTimer.remainingSeconds)}
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-[var(--muted)]">
                    {isExercise ? 'تایمر حرکت' : 'استراحت'} • {restTimer.label}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => adjustRestTimer(-15)}
                  aria-label="۱۵ ثانیه کمتر"
                  className="gymzo-chip-btn inline-flex h-8 w-8 items-center justify-center rounded-full active:scale-90"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={toggleRestTimerPause}
                  aria-label={restTimer.running ? 'توقف موقت' : 'ادامه'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--line-strong)] bg-[var(--surface-hover)] text-[var(--text)] transition active:scale-90"
                >
                  {restTimer.running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => adjustRestTimer(15)}
                  aria-label="۱۵ ثانیه بیشتر"
                  className="gymzo-chip-btn inline-flex h-8 w-8 items-center justify-center rounded-full active:scale-90"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={stopRestTimer}
                  aria-label="بستن تایمر"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition active:scale-90 hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
