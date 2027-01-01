import { AnimatePresence, motion } from 'framer-motion';
import { Flame, Minus, Pause, Play, Plus, Timer, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatSecondsClock } from '../../lib/jalali';

// Asymmetric C1-continuous organic water meniscus (two seamlessly tiled periods: y 0→200)
const ORGANIC_WAVE_FRONT_EDGE =
  'M 5 0 C 5 18, 15 22, 15 36 C 15 52, 2 62, 2 76 C 2 88, 5 92, 5 100 C 5 118, 15 122, 15 136 C 15 152, 2 162, 2 176 C 2 188, 5 192, 5 200';
const ORGANIC_WAVE_FRONT_FILL = `${ORGANIC_WAVE_FRONT_EDGE} L 18 200 L 18 0 Z`;

const ORGANIC_WAVE_BACK_EDGE =
  'M 11 0 C 11 16, 2 24, 2 44 C 2 62, 15 68, 15 84 C 15 92, 11 96, 11 100 C 11 116, 2 124, 2 144 C 2 162, 15 168, 15 184 C 15 192, 11 196, 11 200';
const ORGANIC_WAVE_BACK_FILL = `${ORGANIC_WAVE_BACK_EDGE} L 20 200 L 20 0 Z`;

const MICRO_BUBBLES = [
  { left: '12px', size: 3.5, delay: '0s', duration: '4.4s', bg: 'rgba(255,255,255,0.20)', border: 'rgba(255,255,255,0.48)', bw: 0.75 },
  { left: '28px', size: 2.5, delay: '2.2s', duration: '3.8s', bg: 'rgba(255,255,255,0.24)', border: 'rgba(255,255,255,0.52)', bw: 0.5 },
  { left: '46px', size: 4.5, delay: '1.1s', duration: '5.7s', bg: 'rgba(255,255,255,0.14)', border: 'rgba(255,255,255,0.42)', bw: 0.75 },
  { left: '66px', size: 2.5, delay: '3.4s', duration: '4.1s', bg: 'rgba(255,255,255,0.22)', border: 'rgba(255,255,255,0.50)', bw: 0.5 },
  { left: '88px', size: 4, delay: '0.6s', duration: '6.2s', bg: 'rgba(255,255,255,0.16)', border: 'rgba(255,255,255,0.44)', bw: 0.75 },
  { left: '112px', size: 3, delay: '2.8s', duration: '4.8s', bg: 'rgba(255,255,255,0.20)', border: 'rgba(255,255,255,0.46)', bw: 0.5 },
];

export function RestTimerPill() {
  const { restTimer, adjustRestTimer, toggleRestTimerPause, stopRestTimer } = useApp();

  const ratio =
    restTimer.totalSeconds > 0
      ? Math.max(0, Math.min(1, restTimer.remainingSeconds / restTimer.totalSeconds))
      : 0;
  const isExercise = restTimer.kind === 'exercise';
  // Shift the full-height organic liquid fill toward the start (right) edge in RTL using pure GPU translate3d
  const drainShiftPercent = (1 - ratio) * 100;
  const pausedClass = restTimer.running ? '' : 'timer-wave-paused';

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
            {/* Isolated liquid layer (contain: layout paint prevents any subpixel text shimmer!) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px]"
              style={{
                contain: 'layout paint',
                isolation: 'isolate',
              }}
            >
              {/* Full-capsule organic liquid glass layer (asymmetric sloshing meniscus + caustic light + micro-bubbles) */}
              <div
                className={`absolute inset-0 ${pausedClass}`}
                style={{
                  transform: `translate3d(${drainShiftPercent}%, 0, 0)`,
                  transition: 'transform 0.85s linear',
                  willChange: 'transform',
                }}
              >
                {/* Main translucent liquid body (matches front wave fill exactly for zero seam) */}
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{
                    background: restTimer.running
                      ? 'linear-gradient(90deg, var(--accent-soft-strong) 0%, var(--accent-soft) 72%, transparent 100%)'
                      : 'linear-gradient(90deg, var(--surface-hover) 0%, transparent 100%)',
                    transition: 'background 260ms ease',
                  }}
                >
                  {/* Cylindrical glass top highlight & subtle bottom depth refraction */}
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(255,255,255,0.22) 0%, transparent 38%, rgba(0,0,0,0.08) 100%)',
                    }}
                  />

                  {/* Soft drifting internal caustic light shimmer */}
                  {restTimer.running && (
                    <div
                      className="timer-caustic absolute inset-y-0 left-0 w-[62%]"
                      style={{
                        background:
                          'radial-gradient(ellipse at 50% 25%, rgba(255,255,255,0.34) 0%, transparent 68%)',
                      }}
                    />
                  )}

                  {/* Subtle rising micro-bubbles inside the liquid */}
                  {MICRO_BUBBLES.map((b, i) => (
                    <span
                      key={i}
                      className="timer-bubble absolute bottom-1 rounded-full"
                      style={{
                        left: b.left,
                        width: `${b.size}px`,
                        height: `${b.size}px`,
                        background: b.bg,
                        border: `${b.bw}px solid ${b.border}`,
                        animationDelay: b.delay,
                        animationDuration: b.duration,
                      }}
                    />
                  ))}
                </div>

                {/* Back organic depth layer (locked right edge via transformOrigin: right center — zero gap/seam) */}
                <div
                  className="timer-slosh-back absolute inset-y-0"
                  style={{ left: '-20px', width: '20px', transformOrigin: 'right center' }}
                >
                  <svg
                    viewBox="0 0 20 200"
                    preserveAspectRatio="none"
                    className="timer-wave-back absolute top-0 left-0 h-[200%] w-full"
                    style={{
                      opacity: restTimer.running ? 0.62 : 0.45,
                    }}
                  >
                    <path
                      d={ORGANIC_WAVE_BACK_FILL}
                      style={{
                        fill: restTimer.running ? 'var(--accent-soft)' : 'var(--surface-input)',
                      }}
                    />
                  </svg>
                </div>

                {/* Front organic meniscus (no CSS filter: drop-shadow — pure SVG glow keeps text rock solid!) */}
                <div
                  className="timer-slosh-front absolute inset-y-0"
                  style={{ left: '-18px', width: '18px', transformOrigin: 'right center' }}
                >
                  <svg
                    viewBox="0 0 18 200"
                    preserveAspectRatio="none"
                    className="timer-wave-front absolute top-0 left-0 h-[200%] w-full"
                  >
                    <path
                      d={ORGANIC_WAVE_FRONT_FILL}
                      style={{
                        fill: restTimer.running ? 'var(--accent-soft-strong)' : 'var(--surface-hover)',
                      }}
                    />
                    {/* Soft translucent outer glow stroke (replaces expensive CSS filter: drop-shadow) */}
                    {restTimer.running && (
                      <path
                        d={ORGANIC_WAVE_FRONT_EDGE}
                        fill="none"
                        strokeWidth={4.5}
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                        style={{
                          stroke: 'var(--accent-glow)',
                          opacity: 0.45,
                        }}
                      />
                    )}
                    {/* Crisp delicate glass meniscus highlight */}
                    <path
                      d={ORGANIC_WAVE_FRONT_EDGE}
                      fill="none"
                      strokeWidth={1.15}
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                      style={{
                        stroke: restTimer.running
                          ? 'color-mix(in srgb, var(--accent) 42%, rgba(255,255,255,0.72))'
                          : 'var(--line-strong)',
                      }}
                    />
                  </svg>
                </div>
              </div>
            </div>

            {/* Foreground text & controls isolated on their own crisp, non-animating GPU layer */}
            <div
              className="relative z-10 flex items-center justify-between gap-2"
              style={{
                transform: 'translate3d(0, 0, 0)',
                backfaceVisibility: 'hidden',
              }}
            >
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
                  className="gymzo-chip-btn inline-flex h-8 w-8 items-center justify-center rounded-full active:scale-90"
                  style={{ background: 'color-mix(in srgb, var(--surface-solid) 68%, transparent)' }}
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={toggleRestTimerPause}
                  aria-label={restTimer.running ? 'توقف موقت' : 'ادامه'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--line-strong)] text-[var(--text)] transition active:scale-90"
                  style={{ background: 'color-mix(in srgb, var(--surface-solid) 72%, transparent)' }}
                >
                  {restTimer.running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => adjustRestTimer(15)}
                  aria-label="۱۵ ثانیه بیشتر"
                  className="gymzo-chip-btn inline-flex h-8 w-8 items-center justify-center rounded-full active:scale-90"
                  style={{ background: 'color-mix(in srgb, var(--surface-solid) 68%, transparent)' }}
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
