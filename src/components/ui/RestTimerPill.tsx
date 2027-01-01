import { AnimatePresence, motion } from 'framer-motion';
import { Flame, Minus, Pause, Play, Plus, Timer, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatSecondsClock } from '../../lib/jalali';

// Two mathematically seamless vertical sine periods (y: 0→200) for zero-seam GPU looping
const WAVE_EDGE_PATH =
  'M 2 0 C 2 22, 12 28, 12 50 C 12 72, 2 78, 2 100 C 2 122, 12 128, 12 150 C 12 172, 2 178, 2 200';
const WAVE_FILL_PATH = `${WAVE_EDGE_PATH} L 14 200 L 14 0 Z`;

export function RestTimerPill() {
  const { restTimer, adjustRestTimer, toggleRestTimerPause, stopRestTimer } = useApp();

  const ratio =
    restTimer.totalSeconds > 0
      ? Math.max(0, Math.min(1, restTimer.remainingSeconds / restTimer.totalSeconds))
      : 0;
  const isExercise = restTimer.kind === 'exercise';
  // Shift the full-height liquid fill smoothly to the right (start) edge in RTL using GPU translate3d
  const drainShiftPercent = (1 - ratio) * 100;
  const wavePausedClass = restTimer.running ? '' : 'timer-wave-paused';

  return (
    <AnimatePresence>
      {restTimer.active && (
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -20, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 34, mass: 0.7 }}
          className="pointer-events-none fixed inset-x-0 top-0 z-40 mx-auto w-full max-w-md px-3 pt-safe-pill"
        >
          <div
            className="dynamic-timer-pill pointer-events-auto relative overflow-hidden rounded-[24px] px-3.5 py-2.5"
            style={{
              borderColor: restTimer.running ? 'var(--accent-border)' : 'var(--line-strong)',
            }}
          >
            {/* Full-capsule liquid glass draining body + dual-layer parallax water wave edge */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                transform: `translate3d(${drainShiftPercent}%, 0, 0)`,
                transition: 'transform 0.85s linear',
                willChange: 'transform',
              }}
            >
              {/* Solid liquid gradient fill (matches front wave exactly for zero vertical seam) */}
              <div
                className="absolute inset-0"
                style={{
                  background: restTimer.running
                    ? 'linear-gradient(90deg, var(--accent-soft-strong) 0%, var(--accent-soft) 68%, transparent 100%)'
                    : 'linear-gradient(90deg, var(--surface-hover) 0%, transparent 100%)',
                  transition: 'background 260ms ease',
                }}
              />

              {/* Back soft parallax wave (3.8s reverse) */}
              <svg
                viewBox="0 0 14 200"
                preserveAspectRatio="none"
                className={`timer-wave-back absolute top-0 h-[200%] w-[16px] ${wavePausedClass}`}
                style={{
                  left: '-16px',
                  color: restTimer.running ? 'var(--accent-soft)' : 'var(--surface-input)',
                  opacity: restTimer.running ? 0.85 : 0.55,
                }}
              >
                <path d={WAVE_FILL_PATH} fill="currentColor" />
              </svg>

              {/* Front main wave (2.6s) + glowing accent meniscus crest (flush at x=0, zero overlap stripe) */}
              <svg
                viewBox="0 0 14 200"
                preserveAspectRatio="none"
                className={`timer-wave-front absolute top-0 h-[200%] w-[14px] ${wavePausedClass}`}
                style={{
                  left: '-14px',
                  filter: restTimer.running
                    ? 'drop-shadow(-2px 0 6px var(--accent-glow))'
                    : 'none',
                }}
              >
                <path
                  d={WAVE_FILL_PATH}
                  style={{
                    fill: restTimer.running ? 'var(--accent-soft-strong)' : 'var(--surface-hover)',
                  }}
                />
                <path
                  d={WAVE_EDGE_PATH}
                  fill="none"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  style={{
                    stroke: restTimer.running
                      ? 'color-mix(in srgb, var(--accent) 88%, transparent)'
                      : 'var(--line-strong)',
                  }}
                />
              </svg>
            </div>

            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-sm transition-colors"
                  style={{
                    background: restTimer.running ? 'var(--accent)' : 'var(--surface-hover)',
                    color: restTimer.running ? 'var(--on-accent)' : 'var(--text-2)',
                  }}
                >
                  {isExercise ? <Flame className="h-4 w-4" /> : <Timer className="h-4 w-4" />}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="num ltr text-lg font-bold leading-none text-[var(--text)]">
                      {formatSecondsClock(restTimer.remainingSeconds)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold leading-none ${
                        restTimer.running ? 'text-[var(--accent-text)]' : 'text-[var(--muted)]'
                      }`}
                      style={{
                        background: restTimer.running
                          ? 'color-mix(in srgb, var(--bg) 55%, transparent)'
                          : 'var(--surface-input)',
                      }}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          restTimer.running ? 'timer-live-dot bg-[var(--accent)]' : 'bg-[var(--muted-2)]'
                        }`}
                      />
                      {restTimer.running ? (isExercise ? 'حرکت' : 'استراحت') : 'متوقف'}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-[var(--muted)]">
                    {restTimer.label}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => adjustRestTimer(-15)}
                  aria-label="۱۵ ثانیه کمتر"
                  className="gymzo-chip-btn inline-flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-sm active:scale-90"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={toggleRestTimerPause}
                  aria-label={restTimer.running ? 'توقف موقت' : 'ادامه'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--line-strong)] bg-[var(--surface-hover)] text-[var(--text)] backdrop-blur-sm transition active:scale-90"
                >
                  {restTimer.running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => adjustRestTimer(15)}
                  aria-label="۱۵ ثانیه بیشتر"
                  className="gymzo-chip-btn inline-flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-sm active:scale-90"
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
