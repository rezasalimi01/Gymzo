import { useEffect, useRef } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { KashiProvider } from '@kashi-ui/react';
import { AppProvider } from './context/AppContext';
import { BottomNav } from './components/ui/BottomNav';
import { RestTimerPill } from './components/ui/RestTimerPill';
import { ToastContainer } from './components/ui/ToastContainer';
import { VideoPlayerSheet } from './components/VideoPlayerSheet';
import { OnboardingSheet } from './components/OnboardingSheet';
import { UpdateProvider } from './components/UpdateSheet';
import { HomePage } from './pages/HomePage';
import { WorkoutPage } from './pages/WorkoutPage';
import { SchedulePage } from './pages/SchedulePage';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';

function getRouteKey(pathname: string): string {
  if (pathname.startsWith('/workout')) return '/workout';
  if (pathname.startsWith('/schedule')) return '/schedule';
  if (pathname.startsWith('/history')) return '/history';
  if (pathname.startsWith('/settings')) return '/settings';
  return '/';
}

const TAB_ORDER: Record<string, number> = {
  '/': 0,
  '/schedule': 1,
  '/history': 2,
  '/settings': 3,
};

interface MotionSpec {
  initial: { opacity: number; x?: number; y?: number; scale?: number };
  animate: { opacity: number; x?: number; y?: number; scale?: number };
  exit: { opacity: number; x?: number; y?: number; scale?: number };
  duration: number;
}

function getRouteMotion(fromKey: string, toKey: string): MotionSpec {
  // Entering or leaving focused Gym/Workout mode
  if (toKey === '/workout' && fromKey !== '/workout') {
    return {
      initial: { opacity: 0, y: 14, scale: 0.975 },
      animate: { opacity: 1, y: 0, scale: 1 },
      exit: { opacity: 0, y: 10, scale: 0.985 },
      duration: 0.24,
    };
  }
  if (fromKey === '/workout' && toKey !== '/workout') {
    return {
      initial: { opacity: 0, y: 8, scale: 0.99 },
      animate: { opacity: 1, y: 0, scale: 1 },
      exit: { opacity: 0, y: 12, scale: 0.98 },
      duration: 0.19,
    };
  }

  // Lateral RTL tabs slide gently along reading axis (right tab → left tab glides left)
  const fromIdx = TAB_ORDER[fromKey];
  const toIdx = TAB_ORDER[toKey];
  if (fromIdx !== undefined && toIdx !== undefined && fromIdx !== toIdx) {
    const dir = toIdx > fromIdx ? -1 : 1;
    return {
      initial: { opacity: 0, x: dir * 20 },
      animate: { opacity: 1, x: 0 },
      exit: { opacity: 0, x: -dir * 16 },
      duration: 0.2,
    };
  }

  // Grounded quick fade for utility transitions
  return {
    initial: { opacity: 0, y: 6 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -4 },
    duration: 0.17,
  };
}

function scrollPageToTop() {
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

function ScrollToTop() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    scrollPageToTop();
  }, [pathname, search]);

  return null;
}

function AnimatedRoutes() {
  const location = useLocation();
  const routeKey = getRouteKey(location.pathname);
  const prevKeyRef = useRef(routeKey);
  const motionSpec = getRouteMotion(prevKeyRef.current, routeKey);

  useEffect(() => {
    prevKeyRef.current = routeKey;
  }, [routeKey]);

  return (
    <AnimatePresence
      mode="wait"
      initial={false}
      onExitComplete={scrollPageToTop}
    >
      <motion.main
        key={routeKey}
        initial={motionSpec.initial}
        animate={motionSpec.animate}
        exit={motionSpec.exit}
        transition={{ duration: motionSpec.duration, ease: [0.22, 1, 0.36, 1] }}
        className="pb-nav-safe relative z-10 mx-auto w-full max-w-4xl px-4 pt-safe lg:ps-4 lg:pe-4 lg:pt-8 lg:pb-10"
      >
        <Routes location={location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/workout" element={<WorkoutPage />} />
          <Route path="/workout/:dayId" element={<WorkoutPage />} />
          <Route path="/schedule" element={<SchedulePage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </motion.main>
    </AnimatePresence>
  );
}

function TopStatusScrim() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sync = () => {
      if (ref.current) {
        ref.current.dataset.scrolled = window.scrollY > 4 ? 'true' : 'false';
      }
    };
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    return () => window.removeEventListener('scroll', sync);
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-scrolled="false"
      className="top-status-scrim pointer-events-none fixed inset-x-0 top-0 z-20 lg:hidden"
    />
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <KashiProvider locale="fa">
        <AppProvider>
          <UpdateProvider>
            <HashRouter>
              <div className="relative min-h-[100dvh] w-full overflow-x-clip bg-[var(--bg)]">
                {/* Ambient obsidian + dynamic accent blurred light orbs */}
                <div className="ambient-canvas" aria-hidden="true">
                  <span className="ambient-orb ambient-orb--primary" />
                  <span className="ambient-orb ambient-orb--secondary" />
                </div>

                {/* Progressive glassy blur scrims for scrolled cards on mobile / iOS PWA */}
                <TopStatusScrim />
                <div
                  aria-hidden="true"
                  className="bottom-nav-scrim pointer-events-none fixed inset-x-0 bottom-0 z-20 lg:hidden"
                />

                <ScrollToTop />
                <RestTimerPill />

                <div className="lg:ps-64">
                  <AnimatedRoutes />
                </div>

                <BottomNav />
                <VideoPlayerSheet />
                <OnboardingSheet />
                <ToastContainer />
              </div>
            </HashRouter>
          </UpdateProvider>
        </AppProvider>
      </KashiProvider>
    </MotionConfig>
  );
}
