import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowUpLeft,
  CalendarDays,
  Check,
  Dumbbell,
  Flame,
  Moon,
  Play,
  Scale,
  Settings,
  Sparkles,
  Sun,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  formatJalaliFull,
  getCurrentIranWeekDates,
} from '../lib/jalali';
import { ActivityRing } from '../components/ui/ActivityRing';
import { MiniBarChart } from '../components/ui/MiniBarChart';

const GOAL_LABEL: Record<string, string> = {
  muscle_gain: 'عضله‌سازی',
  knee_recovery: 'ایمنی زانو',
  fat_loss: 'کاهش چربی',
  general_fitness: 'تناسب اندام',
};

export function HomePage() {
  const navigate = useNavigate();
  const {
    data,
    videoMetas,
    todayIso,
    todayWorkoutDayId,
    updateSettings,
    openVideoForExercise,
  } = useApp();

  const isDark = (data.settings.colorMode ?? 'dark') === 'dark';
  const weekDates = useMemo(() => getCurrentIranWeekDates(), []);
  const todayDay = data.program.days.find((d) => d.id === todayWorkoutDayId) ?? null;
  const todaySession = todayWorkoutDayId ? data.sessions[`${todayIso}_${todayWorkoutDayId}`] : undefined;

  const totalSetsToday = useMemo(
    () => (todayDay && !todayDay.isRestDay ? todayDay.exercises.reduce((sum, ex) => sum + ex.sets, 0) : 0),
    [todayDay],
  );

  const completedSetsToday = useMemo(() => {
    if (!todaySession) return 0;
    return Object.values(todaySession.exercises).reduce(
      (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
      0,
    );
  }, [todaySession]);

  const todayPercent = totalSetsToday > 0 ? Math.round((completedSetsToday / totalSetsToday) * 100) : 0;

  const weeklyStats = useMemo(() => {
    let planned = 0;
    let done = 0;
    const perDaySets: number[] = [];

    for (const wd of weekDates) {
      const assignedId = data.schedule[wd.weekdayIndex];
      const dObj = data.program.days.find((d) => d.id === assignedId);
      const sess = assignedId ? data.sessions[`${wd.isoDate}_${assignedId}`] : undefined;
      const setsDone = sess
        ? Object.values(sess.exercises).reduce((acc, ex) => acc + ex.sets.filter((s) => s.completed).length, 0)
        : 0;
      perDaySets.push(setsDone);

      if (dObj && !dObj.isRestDay) {
        planned += 1;
        if (sess?.completed || (setsDone > 0 && wd.isoDate === todayIso && todayPercent >= 80)) {
          done += 1;
        }
      }
    }

    const percent = planned > 0 ? Math.round((done / planned) * 100) : 0;
    return { planned, done, percent, perDaySets };
  }, [data.program.days, data.schedule, data.sessions, todayIso, todayPercent, weekDates]);

  const completedTotalSessions = useMemo(
    () => Object.values(data.sessions).filter((s) => s.completed).length,
    [data.sessions],
  );

  const bmi = useMemo(() => {
    const { heightCm, weightKg } = data.profile;
    if (!heightCm || !weightKg || heightCm <= 0) return null;
    const h = heightCm / 100;
    return weightKg / (h * h);
  }, [data.profile]);

  const uploadedVideoCount = Object.keys(videoMetas).length;
  const userName = data.profile.name || 'ورزشکار';

  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.055 } },
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 14 },
    show: { opacity: 1, y: 0, transition: { duration: 0.38, ease: [0.22, 1, 0.36, 1] as const } },
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-5"
    >
      {/* Top Header */}
      <motion.header
        variants={itemVariants}
        className="flex items-center justify-between gap-3"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border text-base font-bold"
            style={{
              background: 'var(--accent-soft)',
              borderColor: 'var(--accent-border)',
              color: 'var(--accent-text)',
            }}
          >
            {userName.slice(0, 1)}
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold leading-snug text-[var(--text)] sm:text-xl">
              سلام، {userName}
            </h1>
            <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
              {formatJalaliFull(new Date())} • {GOAL_LABEL[data.profile.goal] || 'تناسب اندام'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.88, rotate: 20 }}
            onClick={() => updateSettings({ colorMode: isDark ? 'light' : 'dark' })}
            aria-label={isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تیره'}
            className="gymzo-chip-btn inline-flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-md"
          >
            {isDark ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          </motion.button>
          <Link
            to="/schedule"
            aria-label="برنامه‌ی هفته"
            className="gymzo-chip-btn hidden h-10 w-10 items-center justify-center rounded-full backdrop-blur-md sm:inline-flex"
          >
            <CalendarDays className="h-4.5 w-4.5" />
          </Link>
          <Link
            to="/settings"
            aria-label="تنظیمات و پروفایل"
            className="gymzo-chip-btn hidden h-10 w-10 items-center justify-center rounded-full backdrop-blur-md sm:inline-flex"
          >
            <Settings className="h-4.5 w-4.5" />
          </Link>
        </div>
      </motion.header>

      {/* Bento Dashboard Grid */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        <motion.section
          variants={itemVariants}
          className="accent-hero-card relative flex flex-col justify-between overflow-hidden p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/10 px-3 py-1.5 text-[11px] font-bold leading-none">
                <Sparkles className="h-3.5 w-3.5" />
                پیشرفت این هفته
              </span>
              <div className="num mt-3.5 text-4xl font-bold leading-none tracking-tight sm:text-5xl">
                {weeklyStats.percent}٪
              </div>
              <p className="num mt-2 text-xs font-medium opacity-80">
                {weeklyStats.done} از {weeklyStats.planned} جلسه‌ی برنامه‌ریزی‌شده
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate(todayWorkoutDayId ? `/workout/${todayWorkoutDayId}` : '/workout/day-1')}
              aria-label="ورود به تمرین امروز"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0b0d0a] text-white shadow-lg transition active:scale-90"
            >
              <ArrowUpLeft className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-black/10 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="text-[11px] font-medium opacity-75">برنامه‌ی امروز</div>
              <div className="truncate text-sm font-bold">
                {todayDay ? `روز ${todayDay.dayNumber} — ${todayDay.title}` : 'استراحت کامل'}
              </div>
            </div>
            <span className="num shrink-0 rounded-full bg-black/12 px-2.5 py-1 text-[11px] font-bold">
              {todayDay && !todayDay.isRestDay ? `${todayDay.estimatedMinutes} دقیقه` : 'ریکاوری'}
            </span>
          </div>
        </motion.section>

        <motion.section
          variants={itemVariants}
          className="glass-card flex flex-col justify-between p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <ActivityRing percent={todayPercent} size={68} strokeWidth={7}>
                <Flame className="h-5 w-5 text-[var(--accent-text)]" />
              </ActivityRing>
              <div>
                <div className="text-xs text-[var(--muted)]">ست‌های انجام‌شده‌ی امروز</div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="num text-3xl font-bold leading-none text-[var(--text)]">
                    {completedSetsToday}
                  </span>
                  <span className="num text-xs text-[var(--muted)]">
                    / {totalSetsToday} ست
                  </span>
                </div>
              </div>
            </div>
            <MiniBarChart
              values={weeklyStats.perDaySets}
              activeIndex={weekDates.findIndex((w) => w.isToday)}
              height={42}
            />
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2">
            <div className="rounded-2xl bg-[var(--surface-soft)] px-3 py-2.5">
              <div className="text-[10.5px] text-[var(--muted)]">جلسات ثبت‌شده</div>
              <div className="num mt-0.5 text-base font-bold text-[var(--text)]">
                {completedTotalSessions}
              </div>
            </div>
            <div className="rounded-2xl bg-[var(--surface-soft)] px-3 py-2.5">
              <div className="text-[10.5px] text-[var(--muted)]">ویدیوی آفلاین</div>
              <div className="num mt-0.5 flex items-center gap-1 text-base font-bold text-[var(--text)]">
                {uploadedVideoCount}
                <Video className="h-3.5 w-3.5 text-[var(--accent-text)]" />
              </div>
            </div>
            <div className="rounded-2xl bg-[var(--surface-soft)] px-3 py-2.5">
              <div className="flex items-center gap-1 text-[10.5px] text-[var(--muted)]">
                <Scale className="h-3 w-3" />
                وزن / BMI
              </div>
              <div className="num mt-0.5 text-base font-bold text-[var(--text)]">
                {data.profile.weightKg ? `${data.profile.weightKg}` : '—'}
                {bmi && (
                  <span className="ms-1 text-[10px] font-normal text-[var(--muted)]">
                    ({bmi.toFixed(1)})
                  </span>
                )}
              </div>
            </div>
          </div>
        </motion.section>
      </div>

      {/* 7-Day Interactive Weekly Strip */}
      <motion.section variants={itemVariants} className="glass-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-[var(--text)]">تقویم این هفته</h2>
          <Link
            to="/schedule"
            className="text-xs font-bold text-[var(--accent-text)] hover:underline"
          >
            ویرایش روزها
          </Link>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {weekDates.map((wd) => {
            const assignedId = data.schedule[wd.weekdayIndex];
            const dObj = data.program.days.find((d) => d.id === assignedId);
            const sess = assignedId ? data.sessions[`${wd.isoDate}_${assignedId}`] : undefined;
            const isRest = !dObj || dObj.isRestDay;
            const isDone = Boolean(sess?.completed);

            return (
              <button
                key={wd.isoDate}
                type="button"
                onClick={() => navigate(assignedId ? `/workout/${assignedId}` : '/schedule')}
                className="flex flex-col items-center justify-between rounded-2xl border px-1 py-2.5 transition active:scale-95"
                style={{
                  background: wd.isToday
                    ? 'var(--accent-soft-strong)'
                    : isDone
                      ? 'var(--surface-hover)'
                      : 'var(--surface-soft)',
                  borderColor: wd.isToday
                    ? 'var(--accent-border)'
                    : isDone
                      ? 'var(--accent-border)'
                      : 'var(--line)',
                }}
              >
                <span className="text-[10px] text-[var(--muted)]">
                  {wd.label.slice(0, 2)}
                </span>
                <span
                  className="num my-1 text-sm font-bold"
                  style={{ color: wd.isToday ? 'var(--accent-text)' : 'var(--text)' }}
                >
                  {wd.jalaliDay}
                </span>
                <span
                  className="flex h-4 w-4 items-center justify-center rounded-full"
                  style={{
                    background: isDone
                      ? 'var(--accent)'
                      : 'var(--surface-hover)',
                    color: isDone ? 'var(--on-accent)' : 'var(--muted)',
                  }}
                >
                  {isDone ? (
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  ) : (
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{
                        background: isRest ? 'var(--muted-2)' : 'var(--accent-text)',
                      }}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </motion.section>

      {/* Today's Workout Quick List */}
      <motion.section variants={itemVariants} className="glass-card p-4 sm:p-5">
        <div className="mb-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-[var(--text)]">
              {todayDay ? `تمرین امروز: ${todayDay.title}` : 'امروز روز استراحت است'}
            </h2>
            <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
              {todayDay?.focus || 'خواب کافی، تغذیه و هیدراتاسیون برای ریکاوری بهتر.'}
            </p>
          </div>
          {todayDay && !todayDay.isRestDay && (
            <button
              type="button"
              onClick={() => navigate(`/workout/${todayDay.id}`)}
              className="accent-glow-btn inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition active:scale-95"
            >
              <Dumbbell className="h-3.5 w-3.5" />
              <span>{completedSetsToday > 0 ? 'ادامه‌ی تمرین' : 'شروع تمرین'}</span>
            </button>
          )}
        </div>

        {todayDay && !todayDay.isRestDay && (
          <div className="space-y-2">
            {todayDay.exercises.slice(0, 5).map((ex) => {
              const hasLocal = Boolean(videoMetas[ex.id]);
              const exLog = todaySession?.exercises[ex.id];
              const doneSets = exLog?.sets.filter((s) => s.completed).length ?? 0;
              const isAllDone = doneSets >= ex.sets;

              return (
                <div
                  key={ex.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] px-3.5 py-2.5 transition hover:bg-[var(--surface-hover)]"
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/workout/${todayDay.id}`)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-start"
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold"
                      style={{
                        background: isAllDone ? 'var(--accent)' : 'var(--surface-hover)',
                        color: isAllDone ? 'var(--on-accent)' : 'var(--text-2)',
                      }}
                    >
                      {isAllDone ? <Check className="h-4 w-4 stroke-[3]" /> : <span className="num">{ex.sets}</span>}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-[var(--text)] sm:text-sm">
                        {ex.name}
                      </div>
                      <div className="num truncate text-[11px] text-[var(--muted)]">
                        {ex.sectionTitle} • {ex.sets} × {ex.repsText}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => openVideoForExercise(ex)}
                    aria-label={`ویدیوی ${ex.name}`}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition active:scale-90"
                    style={{
                      background: hasLocal ? 'var(--accent-soft-strong)' : 'var(--surface-input)',
                      borderColor: hasLocal ? 'var(--accent-border)' : 'var(--line)',
                      color: hasLocal ? 'var(--accent-text)' : 'var(--text-2)',
                    }}
                  >
                    <Play className="ms-0.5 h-3.5 w-3.5 fill-current" />
                  </button>
                </div>
              );
            })}

            {todayDay.exercises.length > 5 && (
              <button
                type="button"
                onClick={() => navigate(`/workout/${todayDay.id}`)}
                className="num w-full rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] py-2.5 text-xs font-bold text-[var(--accent-text)] transition hover:bg-[var(--surface-hover)]"
              >
                مشاهده‌ی همه‌ی {todayDay.exercises.length} تمرین امروز
              </button>
            )}
          </div>
        )}
      </motion.section>
    </motion.div>
  );
}
