import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Play,
  ShieldAlert,
  Timer,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Exercise } from '../types/gym';
import { ActivityRing } from '../components/ui/ActivityRing';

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
    openVideoForExercise,
  } = useApp();

  const currentDay =
    data.program.days.find((d) => d.id === dayId) ?? data.program.days[0];
  const sessionId = `${todayIso}_${currentDay.id}`;
  const session = data.sessions[sessionId];

  const [expandedId, setExpandedId] = useState<string | null>(
    () => currentDay.exercises.find((e) => e.sectionCategory === 'main')?.id ?? currentDay.exercises[0]?.id ?? null,
  );

  // Group exercises cleanly by sectionTitle while keeping exact order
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
    <div className="space-y-4">
      {/* Scrollable Day Switcher Strip */}
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {data.program.days.map((d) => {
          const active = d.id === currentDay.id;
          const dSess = data.sessions[`${todayIso}_${d.id}`];
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                navigate(`/workout/${d.id}`, { replace: true });
                setExpandedId(d.exercises.find((e) => e.sectionCategory === 'main')?.id ?? d.exercises[0]?.id ?? null);
              }}
              className="relative shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition active:scale-95"
              style={{
                background: active ? 'var(--accent)' : 'rgba(255,255,255,0.05)',
                borderColor: active ? 'var(--accent)' : 'rgba(255,255,255,0.1)',
                color: active ? 'var(--on-accent)' : 'var(--text-2)',
              }}
            >
              <span className="num inline-flex items-center gap-1.5">
                {dSess?.completed && (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                روز {d.dayNumber}
              </span>
            </button>
          );
        })}
      </div>

      {/* Day Header Card */}
      <section className="glass-card flex items-center justify-between gap-4 p-5">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent)]">
            <span className="num">روز {currentDay.dayNumber} از ۷</span>
            {currentDay.estimatedMinutes > 0 && (
              <>
                <span>•</span>
                <Clock className="h-3 w-3" />
                <span className="num">{currentDay.estimatedMinutes} دقیقه</span>
              </>
            )}
          </div>
          <h1 className="mt-2 truncate text-xl font-bold text-white">
            {currentDay.title}
          </h1>
          <p className="mt-0.5 text-xs text-[var(--muted)]">{currentDay.focus}</p>
        </div>

        <ActivityRing percent={pct} size={68} strokeWidth={6}>
          <span className="num text-xs font-bold text-white">{pct}٪</span>
        </ActivityRing>
      </section>

      {/* Sections & Exercise Cards */}
      <div className="space-y-5">
        {sections.map(([sectionTitle, exercises]) => (
          <section key={sectionTitle} className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-bold text-[var(--accent)]">
                {sectionTitle}
              </h2>
              <span className="num text-[11px] text-[var(--muted)]">
                {exercises.length} حرکت
              </span>
            </div>

            <div className="space-y-2.5">
              {exercises.map((ex) => {
                const isExpanded = expandedId === ex.id;
                const exLog = session?.exercises[ex.id];
                const doneSets = exLog?.sets.filter((s) => s.completed).length ?? 0;
                const allDone = doneSets >= ex.sets;
                const hasLocalVideo = Boolean(videoMetas[ex.id]);

                return (
                  <motion.div
                    layout="position"
                    key={ex.id}
                    className="glass-card overflow-hidden transition-colors"
                    style={{
                      borderColor: allDone
                        ? 'var(--accent-border)'
                        : isExpanded
                          ? 'rgba(255,255,255,0.16)'
                          : 'var(--line)',
                    }}
                  >
                    {/* Card Header */}
                    <div className="flex items-center justify-between gap-2 p-3.5">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : ex.id)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-start"
                      >
                        <div
                          className="num flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-xs font-bold transition-colors"
                          style={{
                            background: allDone
                              ? 'var(--accent)'
                              : doneSets > 0
                                ? 'var(--accent-soft-strong)'
                                : 'rgba(255,255,255,0.06)',
                            color: allDone
                              ? 'var(--on-accent)'
                              : doneSets > 0
                                ? 'var(--accent)'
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
                            <span className="truncate text-sm font-bold text-white">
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
                            background: hasLocalVideo ? 'var(--accent-soft-strong)' : 'rgba(255,255,255,0.05)',
                            borderColor: hasLocalVideo ? 'var(--accent-border)' : 'rgba(255,255,255,0.1)',
                            color: hasLocalVideo ? 'var(--accent)' : 'var(--text-2)',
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
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-white/8 hover:text-white"
                        >
                          <ChevronDown
                            className={`h-4 w-4 transition-transform duration-200 ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Expandable Body: Notes + Set Rows */}
                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden border-t border-white/8"
                        >
                          <div className="space-y-3 p-3.5 pt-3">
                            {(ex.subtitle || ex.alternativeName) && (
                              <div className="flex flex-wrap gap-1.5 text-[11px]">
                                {ex.subtitle && (
                                  <span className="rounded-full bg-white/6 px-2.5 py-1 text-[var(--text-2)]">
                                    {ex.subtitle}
                                  </span>
                                )}
                                {ex.alternativeName && (
                                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[var(--accent)]">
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
                                    : 'rgba(255,255,255,0.04)',
                                  border: ex.isKneeSafetyNote
                                    ? '1px solid rgba(245,185,66,0.28)'
                                    : '1px solid rgba(255,255,255,0.06)',
                                  color: ex.isKneeSafetyNote ? '#ffd77d' : 'var(--text-2)',
                                }}
                              >
                                {ex.isKneeSafetyNote && (
                                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" />
                                )}
                                <span>{ex.notes}</span>
                              </div>
                            )}

                            {/* Rest timer quick launch */}
                            {ex.restSeconds && (
                              <button
                                type="button"
                                onClick={() => startRestTimer(ex.restSeconds!, ex.name)}
                                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/6 px-3 py-1.5 text-[11px] font-medium text-[var(--text-2)] transition active:scale-95 hover:bg-white/12 hover:text-white"
                              >
                                <Timer className="h-3.5 w-3.5 text-[var(--accent)]" />
                                <span className="num">شروع تایمر استراحت ({ex.restText})</span>
                              </button>
                            )}

                            {/* Set-by-set tracking rows */}
                            <div className="space-y-2">
                              <div className="grid grid-cols-[44px_1fr_1fr_44px] items-center gap-2 px-1 text-[10.5px] text-[var(--muted)]">
                                <span className="text-center">ست</span>
                                {!ex.isTimed && <span>وزنه (kg)</span>}
                                <span className={ex.isTimed ? 'col-span-2' : ''}>
                                  {ex.isTimed ? 'زمان / توضیح' : 'تکرار واقعی'}
                                </span>
                                <span className="text-center">تیک</span>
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
                                        : 'rgba(255,255,255,0.03)',
                                      borderColor: setLog.completed
                                        ? 'var(--accent-border)'
                                        : 'rgba(255,255,255,0.07)',
                                    }}
                                  >
                                    <span className="num text-center text-xs font-bold text-[var(--text-2)]">
                                      {idx + 1}
                                    </span>

                                    {!ex.isTimed && (
                                      <input
                                        type="text"
                                        inputMode="decimal"
                                        placeholder="—"
                                        value={setLog.weightKg ?? ''}
                                        onChange={(e) =>
                                          updateSetField(todayIso, currentDay.id, ex, idx, 'weightKg', e.target.value)
                                        }
                                        className="num min-w-0 rounded-xl border border-white/8 bg-black/30 px-2.5 py-2 text-center text-base text-white placeholder:text-[var(--muted-2)] focus:border-[var(--accent)] focus:outline-none sm:text-xs"
                                      />
                                    )}

                                    <input
                                      type="text"
                                      inputMode={ex.isTimed ? 'text' : 'numeric'}
                                      placeholder={ex.repsText}
                                      value={setLog.reps ?? ''}
                                      onChange={(e) =>
                                        updateSetField(todayIso, currentDay.id, ex, idx, 'reps', e.target.value)
                                      }
                                      className={`num min-w-0 rounded-xl border border-white/8 bg-black/30 px-2.5 py-2 text-center text-base text-white placeholder:text-[var(--muted-2)] focus:border-[var(--accent)] focus:outline-none sm:text-xs ${
                                        ex.isTimed ? 'col-span-2' : ''
                                      }`}
                                    />

                                    <motion.button
                                      type="button"
                                      whileTap={{ scale: 0.85 }}
                                      onClick={() => toggleSetComplete(todayIso, currentDay.id, ex, idx)}
                                      aria-label={`تکمیل ست ${idx + 1}`}
                                      className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl transition-colors"
                                      style={{
                                        background: setLog.completed
                                          ? 'var(--accent)'
                                          : 'rgba(255,255,255,0.08)',
                                        color: setLog.completed ? 'var(--on-accent)' : 'var(--muted)',
                                      }}
                                    >
                                      <Check className="h-4.5 w-4.5 stroke-[2.8]" />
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
        ))}
      </div>

      {/* Finish Workout CTA */}
      <div className="pt-2">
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
      </div>
    </div>
  );
}
