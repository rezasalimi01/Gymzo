import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6"
    >
      <AnimatePresence>
        {toasts.map((t) => {
          const icon =
            t.tone === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-[var(--accent-text)]" />
            ) : t.tone === 'danger' ? (
              <AlertCircle className="h-4 w-4 text-[var(--danger)]" />
            ) : t.tone === 'warning' ? (
              <AlertTriangle className="h-4 w-4 text-[var(--warning)]" />
            ) : (
              <Info className="h-4 w-4 text-[var(--info)]" />
            );

          return (
            <motion.button
              key={t.id}
              type="button"
              onClick={() => dismissToast(t.id)}
              initial={{ opacity: 0, y: 18, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.94 }}
              className="glass-nav pointer-events-auto flex max-w-sm items-center gap-2 rounded-full px-4 py-2.5 text-xs font-medium text-[var(--text)]"
            >
              {icon}
              <span>{t.message}</span>
            </motion.button>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
