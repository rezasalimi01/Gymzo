import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Dumbbell,
  Flame,
  Play,
  ShieldAlert,
  Timer,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Exercise } from '../types/gym';
import { ActivityRing } from '../components/ui/ActivityRing';
import { PageHeader } from '../components/ui/PageHeader';
import { formatSecondsClock } from '../lib/jalali';
import { normalizeDigits, sanitizeDecimalInput } from '../lib/numbers';

const DAY_EASE = [0.22, 1, 0.36, 1] as const;
const CARD_EASE = [0.16, 1, 0.3, 1] as const;

const dayPanelVariants = {
  initial: {},
  animate: {},
  exit: (dir: number) => ({
    opacity: 0,
    x: -dir * 10,
    transition: { duration: 0.09, ease: DAY_EASE },
  }),
};

const dayHeroVariants = {
  initial: (dir: number) => ({
    opacity: 0,
    x: dir * 14,
  }),
  animate: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.24, ease: DAY_EASE },
  },
};

// Pure GPU waterfall (opacity + y + tiny scale, zero layout/blur) capped at 6 visible cards
const cardCascadeVariants = {
  initial: {
    opacity: 0,
    y: 14,
    scale: 0.985,
  },
  animate: (idx: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.28,
      delay: Math.min(idx, 5) * 0.035,
      ease: CARD_EASE,
    },
  }),
};

export function WorkoutPage() {
  const { dayId } = useParams<{ dayId: string }>();
  const navigate = useNavigate();
  const {
    data,
    videoMetas,
    todayIso,
    toggleSetComplete,
    updateSetField,
    finishSession,
    startRestTimer,
    startExerciseTimer,
    openVideoForExercise,
  } = useApp();

  const currentDay =
    data.program.days.find((d) => d.id === dayId) ?? data.program.days[0];
  const sessionId = `${todayIso}_${currentDay.id}`;
  const session = data.sessions[sessionId];

  // All exercises start COLLAPSED on entry and on every day switch (no height jump, clean overview!)
  const [expanded, setExpanded] = useState<{ dayId: string; exId: string } | null>(null);
  const expandedId = expanded?.dayId === currentDay.id ? expanded.exId : null;
  const setExpandedId = (nextId: string | null) => {
    setExpanded(nextId ? { dayId: currentDay.id, exId: nextId } : null);
  };

  const prevDayNumberRef = useRef(currentDay.dayNumber);
  const contentScrollRef = useRef<HTMLDivElement>(null);
  const fadeWrapperRef = useRef<HTMLDivElement>(null);
  const dayStripRef = useRef<HTMLDivElement>(null);
  const dayTrackRef = useRef<HTMLDivElement>(null);
  const dayButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Pure-CSS GPU sliding indicator measured directly against the inner track (100% immune to RTL scroll bugs!)
  const [pillRect, setPillRect] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
    ready: boolean;
  }>({ left: 0, top: 0, width: 0, height: 0, ready: false });

  const daySlideDir =
    currentDay.dayNumber > prevDayNumberRef.current
      ? -1
      : currentDay.dayNumber < prevDayNumberRef.current
        ? 1
        : 0;

  const completedKey = data.program.days
    .map((d) => (data.sessions[`${todayIso}_${d.id}`]?.completed ? '1' : '0'))
    .join('');

  // Measure active pill offsetLeft/offsetWidth inside the static inner track (never glitches on scroll!)
  useLayoutEffect(() => {
    const measure = () => {
      const btn = dayButtonRefs.current[currentDay.id];
      if (!btn) return;
      setPillRect({
        left: btn.offsetLeft,
        top: btn.offsetTop,
        width: btn.offsetWidth,
        height: btn.offsetHeight,
        ready: true,
      });
    };

    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [currentDay.id, completedKey]);

  // Sync dynamic left/right feathered fade edges on the NON-scrolling outer wrapper (iOS Safari safe!)
  useEffect(() => {
    const el = dayStripRef.current;
    const wrapper = fadeWrapperRef.current;
    if (!el || !wrapper) return;

    const syncFades = () => {
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      const hasOverflow = maxScroll > 2;
      const absScroll = Math.abs(el.scrollLeft);
      wrapper.dataset.fadeRight = hasOverflow && absScroll > 4 ? 'true' : 'false';
      wrapper.dataset.fadeLeft = hasOverflow && absScroll < maxScroll - 4 ? 'true' : 'false';
    };

    syncFades();
    el.addEventListener('scroll', syncFades, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncFades) : null;
    ro?.observe(el);
    window.addEventListener('resize', syncFades);

    return () => {
      el.removeEventListener('scroll', syncFades);
      ro?.disconnect();
      window.removeEventListener('resize', syncFades);
    };
  }, [data.program.days.length, completedKey]);

  // Scroll-aware top feather underneath the fixed day strip (zero React re-renders!)
  useEffect(() => {
    const scroller = contentScrollRef.current;
    if (!scroller) return;
    const syncTopFade = () => {
      scroller.dataset.scrolled = scroller.scrollTop > 2 ? 'true' : 'false';
    };
    syncTopFade();
    scroller.addEventListener('scroll', syncTopFade, { passive: true });
    return () => scroller.removeEventListener('scroll', syncTopFade);
  }, []);

  // Only nudge the horizontal strip if the selected pill is partially clipped near an edge
  useEffect(() => {
    prevDayNumberRef.current = currentDay.dayNumber;

    const strip = dayStripRef.current;
    const btn = dayButtonRefs.current[currentDay.id];
    if (!strip || !btn || strip.scrollWidth <= strip.clientWidth) return;

    const stripRect = strip.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    const edgeMargin = 20;

    if (btnRect.left < stripRect.left + edgeMargin) {
      strip.scrollBy({ left: btnRect.left - (stripRect.left + edgeMargin), behavior: 'smooth' });
    } else if (btnRect.right > stripRect.right - edgeMargin) {
      strip.scrollBy({ left: btnRect.right - (stripRect.right - edgeMargin), behavior: 'smooth' });
    }
  }, [currentDay.dayNumber, currentDay.id]);

  const sections = useMemo(() => {
    const map = new Map<string, Exercise[]>();
    for (const ex of currentDay.exercises) {
      const list = map.get(ex.sectionTitle) ?? [];
      list.push(ex);
      map.set(ex.sectionTitle, list);
    }
    return Array.from(map.entries());
  }, [currentDay]);

  const totalSets = currentDay.exercises.reduce((sum, ex) => sum + ex.sets, 0);
  const completedSets = session
    ? Object.values(session.exercises).reduce(
        (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
        0,
      )
    : 0;
  const pct = totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Fixed Top Chrome: PageHeader + Day Switcher NEVER move (gentle +6px top breathing room) */}
      <div className="shrink-0 space-y-4 pt-1.5 pb-2.5">
        <PageHeader
          icon={Dumbbell}
          title="برنامه‌ی تمرین"
          subtitle="انتخاب روز و ثبت ست‌ها"
          badge={
            <span
              className="num inline-flex items-center rounded-full px-2.5 pt-1.5 pb-1 text-[11px] font-bold leading-none"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
            >
              روز {currentDay.dayNumber}
            </span>
          }
        />

        {/* Pure-CSS GPU sliding day pill inside feathered outer wrapper (zero Framer layoutId lag!) */}
        <div
          ref={fadeWrapperRef}
          data-fade-left="false"
          data-fade-right="false"
          className="day-strip-fade -mx-1"
        >
          <div
            ref={dayStripRef}
            className="no-scrollbar overflow-x-auto px-2 pt-1 pb-2"
            style={{ touchAction: 'pan-x' }}
          >
            <div ref={dayTrackRef} className="relative flex w-max gap-2">
              {/* Single hardware-accelerated sliding indicator pill */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 rounded-full"
                style={{
                  width: `${pillRect.width}px`,
                  height: `${pillRect.height}px`,
                  transform: `translate3d(${pillRect.left}px, ${pillRect.top}px, 0)`,
                  opacity: pillRect.ready ? 1 : 0,
                  background: 'var(--accent)',
                  boxShadow: '0 4px 12px -4px var(--accent-glow)',
                  transition: pillRect.ready
                    ? 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), width 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 160ms ease'
                    : 'none',
                  willChange: 'transform, width',
                }}
              />

              {data.program.days.map((d) => {
                const active = d.id === currentDay.id;
                const dSess = data.sessions[`${todayIso}_${d.id}`];
                return (
                  <button
                    key={d.id}
                    ref={(el) => {
                      dayButtonRefs.current[d.id] = el;
                    }}
                    type="button"
                    onClick={() => {
                      if (d.id === currentDay.id) {
                        contentScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                        return;
                      }
                      setExpanded(null);
                      navigate(`/workout/${d.id}`, { replace: true });
                    }}
                    className="relative z-10 shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition-colors duration-200 active:scale-95"
                    style={{
                      background: active ? 'transparent' : 'var(--surface-input)',
                      borderColor: active ? 'transparent' : 'var(--line)',
                      color: active ? 'var(--on-accent)' : 'var(--text-2)',
                    }}
                  >
                    <span className="num inline-flex items-center gap-1.5">
                      {dSess?.completed && <CheckCircle2 className="h-3.5 w-3.5" />}
                      روز {d.dayNumber}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Fixed-Height Internal Scroll Region with soft scroll-aware top feather mask */}
      <div
        ref={contentScrollRef}
        data-scrolled="false"
        className="workout-scroll-fade pb-nav-safe no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain pt-1.5 lg:pb-10"
      >
        <AnimatePresence
          mode="wait"
          custom={daySlideDir}
          initial={false}
          onExitComplete={() => {
            if (contentScrollRef.current) {
              contentScrollRef.current.scrollTop = 0;
              contentScrollRef.current.dataset.scrolled = 'false';
            }
          }}
        >
          <motion.div
            key={currentDay.id}
            custom={daySlideDir}
            variants={dayPanelVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="space-y-5"
          >
            {/* Day Header Card (locked min-height across all 7 days) */}
            <motion.section
              custom={daySlideDir}
              variants={dayHeroVariants}
              className="glass-card flex min-h-[124px] items-center justify-between gap-4 p-5"
            >
              <div className="min-w-0">
                <div
                  className="mb-2.5 inline-flex items-center gap-1.5 rounded-full px-3.5 pt-1.5 pb-1 text-[11px] font-bold leading-none"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                >
                  <span className="num">روز {currentDay.dayNumber} از ۷</span>
                  {currentDay.estimatedMinutes > 0 && (
                    <>
                      <span className="opacity-60">•</span>
                      <Clock className="h-3 w-3" />
                      <span className="num">{currentDay.estimatedMinutes} دقیقه</span>
                    </>
                  )}
                </div>
                <h2 className="truncate text-lg font-bold leading-tight text-[var(--text)] sm:text-xl">
                  {currentDay.title}
                </h2>
                <p className="mt-1.5 line-clamp-2 min-h-[2.45em] text-xs leading-relaxed text-[var(--muted)]">
                  {currentDay.focus}
                </p>
              </div>

              <ActivityRing percent={pct} size={68} strokeWidth={6}>
                <span className="num text-xs font-bold text-[var(--text)]">{pct}٪</span>
              </ActivityRing>
            </motion.section>

            {/* Sections & Exercise Cards (clean collapsed start + silky GPU waterfall entrance) */}
            <div className="space-y-5">
              {(() => {
                let cardIdx = 0;
                return sections.map(([sectionTitle, exercises]) => {
                  const sectionStartIdx = cardIdx;
                  return (
                    <section key={sectionTitle} className="space-y-2.5">
                      <motion.div
                        custom={sectionStartIdx}
                        variants={cardCascadeVariants}
                        className="flex items-center justify-between px-1"
                      >
                        <h2 className="text-xs font-bold text-[var(--accent-text)]">
                          {sectionTitle}
                        </h2>
                        <span className="num text-[11px] text-[var(--muted)]">
                          {exercises.length} حرکت
                        </span>
                      </motion.div>

                      <div className="space-y-2.5">
                        {exercises.map((ex) => {
                          const currentIdx = cardIdx++;
                          const isExpanded = expandedId === ex.id;
                          const exLog = session?.exercises[ex.id];
                          const doneSets = exLog?.sets.filter((s) => s.completed).length ?? 0;
                          const allDone = doneSets >= ex.sets;
                          const hasLocalVideo = Boolean(videoMetas[ex.id]);

                          return (
                            <motion.div
                              key={ex.id}
                              custom={currentIdx}
                              variants={cardCascadeVariants}
                              className="glass-card overflow-hidden transition-colors"
                              style={{
                                borderColor: allDone
                                  ? 'var(--accent-border)'
                                  : isExpanded
                                    ? 'var(--line-strong)'
                                    : 'var(--line)',
                              }}
                            >
                    {/* Card Header */}
                    <div className="flex items-center justify-between gap-2.5 p-4">
                      <button
                        type="button"
                        onClick={() => {
                          const willExpand = !isExpanded;
                          setExpandedId(willExpand ? ex.id : null);
                        }}
                        className="flex min-w-0 flex-1 items-center gap-3 text-start"
                      >
                        <div
                          className="num flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-xs font-bold transition-colors"
                          style={{
                            background: allDone
                              ? 'var(--accent)'
                              : doneSets > 0
                                ? 'var(--accent-soft-strong)'
                                : 'var(--surface-input)',
                            color: allDone
                              ? 'var(--on-accent)'
                              : doneSets > 0
                                ? 'var(--accent-text)'
                                : 'var(--text-2)',
                          }}
                        >
                          {allDone ? (
                            <Check className="h-4.5 w-4.5 stroke-[3]" />
                          ) : (
                            `${doneSets}/${ex.sets}`
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-bold text-[var(--text)]">
                              {ex.name}
                            </span>
                            {ex.isKneeSafetyNote && (
                              <ShieldAlert
                                className="h-3.5 w-3.5 shrink-0 text-[var(--warning)]"
                                aria-label="دارای نکته‌ی ایمنی زانو"
                              />
                            )}
                          </div>
                          <div className="num mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[var(--muted)]">
                            <span>{ex.sets} × {ex.repsText}</span>
                            {ex.intensity && <span className="num-en text-[var(--text-2)]">{ex.intensity}</span>}
                            {ex.tempo && <span className="num-en">تمپو: {ex.tempo}</span>}
                          </div>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openVideoForExercise(ex)}
                          aria-label={`باز کردن ویدیوی ${ex.name}`}
                          className="inline-flex h-9 items-center gap-1 rounded-full border px-2.5 text-[11px] font-bold transition active:scale-90"
                          style={{
                            background: hasLocalVideo ? 'var(--accent-soft-strong)' : 'var(--surface-input)',
                            borderColor: hasLocalVideo ? 'var(--accent-border)' : 'var(--line)',
                            color: hasLocalVideo ? 'var(--accent-text)' : 'var(--text-2)',
                          }}
                        >
                          {hasLocalVideo ? (
                            <Play className="h-3.5 w-3.5 fill-current" />
                          ) : (
                            <Video className="h-3.5 w-3.5" />
                          )}
                          <span className="hidden sm:inline">
                            {hasLocalVideo ? 'ویدیو' : 'افزودن'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : ex.id)}
                          aria-label="باز و بسته کردن جزئیات"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
                        >
                          <ChevronDown
                            className={`h-4 w-4 transition-transform duration-200 ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Expandable Body */}
                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden border-t border-[var(--line)]"
                        >
                          <div className="space-y-3.5 p-4">
                            {(ex.subtitle || ex.alternativeName) && (
                              <div className="flex flex-wrap gap-1.5 text-[11px]">
                                {ex.subtitle && (
                                  <span className="rounded-full bg-[var(--surface-input)] px-2.5 py-1 text-[var(--text-2)]">
                                    {ex.subtitle}
                                  </span>
                                )}
                                {ex.alternativeName && (
                                  <span className="rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-1 font-medium text-[var(--accent-text)]">
                                    جایگزین: {ex.alternativeName}
                                  </span>
                                )}
                              </div>
                            )}

                            {ex.notes && (
                              <div
                                className="flex items-start gap-2 rounded-2xl px-3 py-2 text-xs leading-relaxed"
                                style={{
                                  background: ex.isKneeSafetyNote
                                    ? 'var(--warning-soft)'
                                    : 'var(--surface-soft)',
                                  border: ex.isKneeSafetyNote
                                    ? '1px solid var(--warning-border)'
                                    : '1px solid var(--line)',
                                  color: ex.isKneeSafetyNote ? 'var(--warning-text)' : 'var(--text-2)',
                                }}
                              >
                                {ex.isKneeSafetyNote && (
                                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" />
                                )}
                                <span>{ex.notes}</span>
                              </div>
                            )}

                            {/* Quick Timer Buttons */}
                            <div className="flex flex-wrap items-center gap-2">
                              {ex.isTimed && ex.durationSeconds && (
                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.94 }}
                                  onClick={() => startExerciseTimer(ex)}
                                  className="accent-glow-btn inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition"
                                >
                                  <Flame className="h-3.5 w-3.5" />
                                  <span className="num">
                                    شروع تایمر حرکت ({formatSecondsClock(ex.durationSeconds)})
                                  </span>
                                </motion.button>
                              )}
                              {ex.restSeconds && (
                                <button
                                  type="button"
                                  onClick={() => startRestTimer(ex.restSeconds!, ex.name, 'rest')}
                                  className="gymzo-chip-btn inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium active:scale-95"
                                >
                                  <Timer className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                                  <span className="num">استراحت ({ex.restText})</span>
                                </button>
                              )}
                            </div>

                            {/* Set-by-set tracking rows */}
                            <div className="space-y-2">
                              <div className="grid grid-cols-[44px_1fr_1fr_44px] items-center gap-2 px-1 text-[10.5px] text-[var(--muted)]">
                                <span className="text-center">ست</span>
                                {!ex.isTimed && <span>وزنه (kg)</span>}
                                <span className={ex.isTimed ? 'col-span-2' : ''}>
                                  {ex.isTimed ? 'مدت / یادداشت' : 'تکرار واقعی'}
                                </span>
                                <span className="text-center">{ex.isTimed ? 'تایمر' : 'تیک'}</span>
                              </div>

                              {Array.from({ length: ex.sets }, (_, idx) => {
                                const setLog = exLog?.sets[idx] ?? { completed: false };
                                return (
                                  <div
                                    key={idx}
                                    className="grid grid-cols-[44px_1fr_1fr_44px] items-center gap-2 rounded-2xl border p-1.5 transition-colors"
                                    style={{
                                      background: setLog.completed
                                        ? 'var(--accent-soft)'
                                        : 'var(--surface-soft)',
                                      borderColor: setLog.completed
                                        ? 'var(--accent-border)'
                                        : 'var(--line)',
                                    }}
                                  >
                                    <span className="num text-center text-xs font-bold text-[var(--text-2)]">
                                      {idx + 1}
                                    </span>

                                    {!ex.isTimed && (
                                      <input
                                        type="text"
                                        inputMode="decimal"
                                        dir="ltr"
                                        autoComplete="off"
                                        placeholder="—"
                                        value={setLog.weightKg ?? ''}
                                        onChange={(e) =>
                                          updateSetField(todayIso, currentDay.id, ex, idx, 'weightKg', e.target.value)
                                        }
                                        onBlur={(e) => {
                                          const cleaned = sanitizeDecimalInput(e.target.value);
                                          if (cleaned !== (setLog.weightKg ?? '')) {
                                            updateSetField(todayIso, currentDay.id, ex, idx, 'weightKg', cleaned);
                                          }
                                        }}
                                        className="gymzo-input num min-w-0 rounded-xl px-2.5 py-2 text-center text-base sm:text-xs"
                                        style={{ background: 'var(--surface-input-deep)' }}
                                      />
                                    )}

                                    <input
                                      type="text"
                                      inputMode={ex.isTimed ? 'text' : 'numeric'}
                                      dir={ex.isTimed ? undefined : 'ltr'}
                                      autoComplete="off"
                                      placeholder={ex.repsText}
                                      value={setLog.reps ?? ''}
                                      onChange={(e) =>
                                        updateSetField(todayIso, currentDay.id, ex, idx, 'reps', e.target.value)
                                      }
                                      onBlur={(e) => {
                                        const cleaned = normalizeDigits(e.target.value);
                                        if (cleaned !== (setLog.reps ?? '')) {
                                          updateSetField(todayIso, currentDay.id, ex, idx, 'reps', cleaned);
                                        }
                                      }}
                                      className={`gymzo-input num min-w-0 rounded-xl px-2.5 py-2 text-center text-base sm:text-xs ${
                                        ex.isTimed ? 'col-span-2' : ''
                                      }`}
                                      style={{ background: 'var(--surface-input-deep)' }}
                                    />

                                    <motion.button
                                      type="button"
                                      whileTap={{ scale: 0.85 }}
                                      onClick={() => {
                                        if (
                                          ex.isTimed &&
                                          ex.durationSeconds &&
                                          !setLog.completed &&
                                          (data.settings.autoStartExerciseTimer ?? true)
                                        ) {
                                          startExerciseTimer(ex);
                                        }
                                        toggleSetComplete(todayIso, currentDay.id, ex, idx);
                                      }}
                                      aria-label={ex.isTimed ? `شروع و ثبت ست ${idx + 1}` : `تکمیل ست ${idx + 1}`}
                                      className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl transition-colors"
                                      style={{
                                        background: setLog.completed
                                          ? 'var(--accent)'
                                          : 'var(--surface-hover)',
                                        color: setLog.completed ? 'var(--on-accent)' : 'var(--text-2)',
                                      }}
                                    >
                                      {setLog.completed ? (
                                        <Check className="h-4.5 w-4.5 stroke-[2.8]" />
                                      ) : ex.isTimed ? (
                                        <Play className="ms-0.5 h-3.5 w-3.5 fill-current" />
                                      ) : (
                                        <Check className="h-4.5 w-4.5 stroke-[2.8]" />
                                      )}
                                    </motion.button>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                            </motion.div>
                          );
                        })}
                      </div>
                    </section>
                  );
                });
              })()}
            </div>

            {/* Finish Workout CTA */}
            <motion.div
              custom={currentDay.exercises.length}
              variants={cardCascadeVariants}
              className="pt-2"
            >
              <button
                type="button"
                onClick={() => finishSession(todayIso, currentDay.id)}
                className="accent-glow-btn flex w-full items-center justify-center gap-2 rounded-full py-4 text-sm font-bold transition active:scale-[0.98]"
              >
                <CheckCircle2 className="h-5 w-5" />
                <span>
                  {session?.completed
                    ? 'این جلسه ثبت شده (به‌روزرسانی وضعیت)'
                    : 'پایان و ثبت جلسه‌ی امروز'}
                </span>
              </button>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
