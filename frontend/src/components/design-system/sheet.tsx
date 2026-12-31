import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  side?: 'right' | 'left' | 'bottom';
  widthClassName?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

const slideConfig = {
  right: {
    container: 'inset-y-0 right-0 h-full w-full border-l',
    initial: { x: '100%' },
    animate: { x: 0 },
    exit: { x: '100%' },
  },
  left: {
    container: 'inset-y-0 left-0 h-full w-full border-r',
    initial: { x: '-100%' },
    animate: { x: 0 },
    exit: { x: '-100%' },
  },
  bottom: {
    container: 'inset-x-0 bottom-0 max-h-[88vh] w-full rounded-t-2xl border-t',
    initial: { y: '100%' },
    animate: { y: 0 },
    exit: { y: '100%' },
  },
};

export const Sheet: React.FC<SheetProps> = ({
  open,
  onOpenChange,
  title,
  description,
  side = 'right',
  widthClassName = 'sm:max-w-[460px]',
  footer,
  children,
  className,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onOpenChange]);

  const cfg = slideConfig[side];

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => onOpenChange(false)}
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={cfg.initial}
            animate={cfg.animate}
            exit={cfg.exit}
            transition={{ type: 'spring', stiffness: 420, damping: 38 }}
            className={cn(
              'fixed z-50 flex flex-col border-[var(--ds-border)] bg-[var(--ds-surface)] shadow-[var(--ds-shadow-md)]',
              cfg.container,
              side !== 'bottom' && widthClassName,
              className,
            )}
          >
            {side === 'bottom' && (
              <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-[var(--ds-border-strong)] shrink-0" />
            )}

            {(title || description) && (
              <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-3.5 border-b border-[var(--ds-border)] shrink-0">
                <div className="min-w-0">
                  {title && (
                    <h2 className="text-base font-semibold tracking-tight text-[var(--ds-fg)] truncate">
                      {title}
                    </h2>
                  )}
                  {description && (
                    <p className="mt-0.5 text-xs text-[var(--ds-fg-muted)] leading-relaxed">
                      {description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  aria-label="Close drawer"
                  className="rounded-lg p-1.5 text-[var(--ds-fg-muted)] hover:bg-[var(--ds-surface-muted)] hover:text-[var(--ds-fg)] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

            {footer && (
              <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-[var(--ds-border)] bg-[var(--ds-surface-muted)]/40 shrink-0 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
                {footer}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
