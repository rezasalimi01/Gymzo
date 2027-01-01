import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Pause, Play, Plus, Timer, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatSecondsClock } from '../../lib/jalali';

export function RestTimerPill() {
  const { restTimer, adjustRestTimer, toggleRestTimerPause, stopRestTimer } = useApp();

  const progress =
    restTimer.totalSeconds > 0
      ? (restTimer.remainingSeconds / restTimer.totalSeconds) * 100
      : 0;

  return (
    <AnimatePresence>
      {restTimer.active && (
        <motion.div
          initial={{ y: -24, opacity: 0, scale: 0.96 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -24, opacity: 0, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 360, damping: 30 }}
          className="fixed inset-x-0 top-0 z-40 mx-auto w-full max-w-md px-3 pt-safe pointer-events-none"
        >
          <div className="glass-nav pointer-events-auto relative overflow-hidden rounded-[22px] px-3.5 py-2.5">
            {/* Animated progress fill */}
            <div
              className="absolute inset-y-0 start-0 transition-all duration-700 ease-linear"
              style={{
                width: `${progress}%`,
                background: 'var(--accent-soft)',
              }}
            />

            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                  style={{ background: 'var(--accent)', color: 'var(--on-accent)' }}
                >
                  <Timer className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="num text-lg font-bold leading-none text-white ltr text-end">
                    {formatSecondsClock(restTimer.remainingSeconds)}
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-[var(--muted)]">
                    استراحت • {restTimer.label}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => adjustRestTimer(-15)}
                  aria-label="۱۵ ثانیه کمتر"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/8 text-[var(--text-2)] transition active:scale-90 hover:bg-white/15"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={toggleRestTimerPause}
                  aria-label={restTimer.running ? 'توقف موقت' : 'ادامه'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/12 text-white transition active:scale-90 hover:bg-white/20"
                >
                  {restTimer.running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => adjustRestTimer(15)}
                  aria-label="۱۵ ثانیه بیشتر"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/8 text-[var(--text-2)] transition active:scale-90 hover:bg-white/15"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={stopRestTimer}
                  aria-label="بستن تایمر"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/6 text-[var(--muted)] transition active:scale-90 hover:bg-white/15 hover:text-white"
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
