import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  maxWidthClass?: string;
  fullScreen?: boolean;
  children: ReactNode;
}

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-xl',
  fullScreen = false,
  children,
}: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className={`fixed inset-0 flex justify-center ${
            fullScreen
              ? 'z-[80] items-stretch bg-black p-0'
              : 'z-50 items-end sm:items-center sm:p-4'
          }`}
        >
          {!fullScreen && (
            <motion.button
              type="button"
              aria-label="بستن پنجره"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onClose}
              className="absolute inset-0 backdrop-blur-sm"
              style={{ background: 'var(--backdrop-bg)' }}
            />
          )}

          <motion.div
            role="dialog"
            aria-modal="true"
            initial={fullScreen ? false : { y: '100%', opacity: 0.7 }}
            animate={fullScreen ? { y: 0, opacity: 1 } : { y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.5 }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className={
              fullScreen
                ? 'relative z-10 flex h-[100dvh] w-screen flex-col overflow-hidden bg-black'
                : `glass-sheet relative z-10 flex max-h-[92dvh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] sm:border`
            }
            style={fullScreen ? undefined : { borderColor: 'var(--line-strong)' }}
          >
            {!fullScreen && (
              <div className="flex justify-center pt-3 pb-1 sm:hidden">
                <span className="h-1 w-10 rounded-full bg-[var(--line-strong)]" />
              </div>
            )}

            {!fullScreen && (title || subtitle) && (
              <div className="flex items-start justify-between gap-3 px-5 pt-2 pb-3 sm:pt-5">
                <div className="min-w-0">
                  {title && (
                    <h2 className="truncate text-base font-bold text-[var(--text)]">
                      {title}
                    </h2>
                  )}
                  {subtitle && (
                    <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                      {subtitle}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="بستن"
                  className="gymzo-chip-btn inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <div
              className={
                fullScreen
                  ? 'flex-1 overflow-hidden p-0'
                  : 'pb-safe flex-1 overflow-y-auto overscroll-contain px-5 pb-6'
              }
            >
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
