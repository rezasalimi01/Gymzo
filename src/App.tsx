import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { KashiProvider } from '@kashi-ui/react';
import { AppProvider } from './context/AppContext';
import { BottomNav } from './components/ui/BottomNav';
import { RestTimerPill } from './components/ui/RestTimerPill';
import { ToastContainer } from './components/ui/ToastContainer';
import { VideoPlayerSheet } from './components/VideoPlayerSheet';
import { OnboardingSheet } from './components/OnboardingSheet';
import { HomePage } from './pages/HomePage';
import { WorkoutPage } from './pages/WorkoutPage';
import { SchedulePage } from './pages/SchedulePage';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.main
        key={location.pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="pb-nav-safe relative z-10 mx-auto w-full max-w-4xl px-4 pt-safe lg:ps-4 lg:pe-4 lg:pb-10"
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

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <KashiProvider locale="fa">
        <AppProvider>
          <HashRouter>
            <div className="relative min-h-[100dvh] w-full overflow-x-clip bg-[var(--bg)]">
              {/* Ambient obsidian + dynamic accent blurred light orbs */}
              <div className="ambient-canvas" aria-hidden="true">
                <span className="ambient-orb ambient-orb--primary" />
                <span className="ambient-orb ambient-orb--secondary" />
              </div>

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
        </AppProvider>
      </KashiProvider>
    </MotionConfig>
  );
}
