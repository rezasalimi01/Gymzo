import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CalendarDays,
  Dumbbell,
  History,
  Home,
  Settings,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

const NAV_ITEMS = [
  { to: '/', label: 'خانه', icon: Home },
  { to: '/schedule', label: 'هفته', icon: CalendarDays },
  { to: '/history', label: 'تاریخچه', icon: History },
  { to: '/settings', label: 'تنظیمات', icon: Settings },
];

export function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const { todayWorkoutDayId } = useApp();

  const goWorkout = () => {
    navigate(todayWorkoutDayId ? `/workout/${todayWorkoutDayId}` : '/workout/day-1');
  };

  const isWorkoutRoute = location.pathname.startsWith('/workout');

  return (
    <>
      {/* Mobile floating pill bar */}
      <nav
        aria-label="ناوبری اصلی موبایل"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 lg:hidden"
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 14px)' }}
      >
        <div className="glass-nav pointer-events-auto relative flex w-full max-w-[400px] items-center justify-between gap-1 rounded-[34px] px-2 py-2">
          {NAV_ITEMS.slice(0, 2).map((item) => {
            const Icon = item.icon;
            const active =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to);

            return (
              <NavLink
                key={item.to}
                to={item.to}
                aria-label={item.label}
                className="relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-2 transition-colors"
              >
                {active && (
                  <motion.span
                    layoutId="mobile-nav-pill"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: 'var(--accent-soft-strong)',
                      border: '1px solid var(--accent-border)',
                    }}
                  />
                )}
                <Icon
                  className="relative z-10 h-5 w-5"
                  style={{ color: active ? 'var(--accent-text)' : 'var(--muted)' }}
                />
                <span
                  className="relative z-10 text-[10.5px] font-medium"
                  style={{ color: active ? 'var(--text)' : 'var(--muted)' }}
                >
                  {item.label}
                </span>
              </NavLink>
            );
          })}

          {/* Elevated center action button */}
          <motion.button
            type="button"
            onClick={goWorkout}
            aria-label="شروع تمرین امروز"
            whileTap={{ scale: 0.92 }}
            className="accent-glow-btn relative mx-1 -mt-7 flex h-15 w-15 shrink-0 items-center justify-center rounded-full border-4 transition-transform"
            style={{
              borderColor: 'var(--nav-cutout)',
              transform: isWorkoutRoute ? 'scale(1.06)' : 'scale(1)',
            }}
          >
            <Dumbbell className="h-6 w-6 stroke-[2.3]" />
          </motion.button>

          {NAV_ITEMS.slice(2).map((item) => {
            const Icon = item.icon;
            const active = location.pathname.startsWith(item.to);

            return (
              <NavLink
                key={item.to}
                to={item.to}
                aria-label={item.label}
                className="relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-2 transition-colors"
              >
                {active && (
                  <motion.span
                    layoutId="mobile-nav-pill"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: 'var(--accent-soft-strong)',
                      border: '1px solid var(--accent-border)',
                    }}
                  />
                )}
                <Icon
                  className="relative z-10 h-5 w-5"
                  style={{ color: active ? 'var(--accent-text)' : 'var(--muted)' }}
                />
                <span
                  className="relative z-10 text-[10.5px] font-medium"
                  style={{ color: active ? 'var(--text)' : 'var(--muted)' }}
                >
                  {item.label}
                </span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* Desktop Glass Sidebar */}
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 flex-col p-4 lg:flex">
        <div className="glass-card flex h-full flex-col justify-between p-4">
          <div>
            <div className="mb-6 flex items-center gap-3 px-2">
              <div className="accent-glow-btn flex h-11 w-11 items-center justify-center rounded-2xl">
                <Dumbbell className="h-5 w-5 stroke-[2.4]" />
              </div>
              <div className="min-w-0">
                <div className="text-lg font-bold tracking-tight text-[var(--text)]">GymZo</div>
                <div className="text-xs text-[var(--muted)]">همراه آفلاین باشگاه</div>
              </div>
            </div>

            <button
              type="button"
              onClick={goWorkout}
              className={`accent-glow-btn mb-4 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold transition active:scale-[0.98] ${
                isWorkoutRoute ? 'ring-2 ring-[var(--accent-border)]' : ''
              }`}
            >
              <Dumbbell className="h-4 w-4 stroke-[2.4]" />
              <span>حالت تمرین امروز</span>
            </button>

            <div className="flex flex-col gap-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.to === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(item.to);

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className="relative flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-colors"
                    style={{
                      color: active ? 'var(--accent-text)' : 'var(--text-2)',
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="desktop-nav-pill"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-2xl"
                        style={{
                          background: 'var(--accent-soft)',
                          border: '1px solid var(--accent-border)',
                        }}
                      />
                    )}
                    <Icon className="relative z-10 h-4.5 w-4.5" />
                    <span className="relative z-10">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>

          <div className="glass-card-soft p-3 text-xs text-[var(--muted)]">
            <div className="flex items-center justify-between">
              <span>حالت ذخیره‌سازی</span>
              <span className="inline-flex items-center gap-1.5 font-bold text-[var(--accent-text)]">
                <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                آفلاین
              </span>
            </div>
            <p className="mt-1.5 leading-relaxed text-[11px]">
              داده‌ها و ویدیوها روی حافظه‌ی مرورگر همین دستگاه می‌مانند.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
