import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

export interface TabItem {
  value: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  count?: number;
  disabled?: boolean;
}

export interface TabsProps {
  items: TabItem[];
  value: string;
  onValueChange: (value: string) => void;
  layoutId?: string;
  variant?: 'pill' | 'underline';
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({
  items,
  value,
  onValueChange,
  layoutId = 'ds-active-tab',
  variant = 'pill',
  className,
}) => {
  if (variant === 'underline') {
    return (
      <div
        role="tablist"
        className={cn(
          'flex items-center gap-1 border-b border-[var(--ds-border)] overflow-x-auto',
          className,
        )}
      >
        {items.map((item) => {
          const active = item.value === value;
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={item.disabled}
              onClick={() => onValueChange(item.value)}
              className={cn(
                'relative inline-flex items-center gap-1.5 px-3 py-2.5 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none',
                active
                  ? 'text-[var(--ds-primary)]'
                  : 'text-[var(--ds-fg-muted)] hover:text-[var(--ds-fg)]',
              )}
            >
              {item.icon && <span className="shrink-0">{item.icon}</span>}
              <span>{item.label}</span>
              {typeof item.count === 'number' && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] font-semibold ds-tabular',
                    active
                      ? 'bg-[var(--ds-primary-soft)] text-[var(--ds-primary)]'
                      : 'bg-[var(--ds-surface-muted)] text-[var(--ds-fg-muted)]',
                  )}
                >
                  {item.count}
                </span>
              )}
              {active && (
                <motion.span
                  layoutId={layoutId}
                  transition={{ type: 'spring', stiffness: 450, damping: 36 }}
                  className="absolute inset-x-1 bottom-0 h-0.5 rounded-full bg-[var(--ds-primary)]"
                />
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      className={cn(
        'inline-flex items-center gap-1 rounded-xl bg-[var(--ds-surface-muted)] p-1 border border-[var(--ds-border)] overflow-x-auto max-w-full',
        className,
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={item.disabled}
            onClick={() => onValueChange(item.value)}
            className={cn(
              'relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none',
              active
                ? 'text-[var(--ds-fg)]'
                : 'text-[var(--ds-fg-muted)] hover:text-[var(--ds-fg)]',
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute inset-0 rounded-lg bg-[var(--ds-surface)] border border-[var(--ds-border)] shadow-[var(--ds-shadow-xs)]"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {item.icon && <span className="shrink-0">{item.icon}</span>}
              <span>{item.label}</span>
              {typeof item.count === 'number' && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] font-semibold ds-tabular',
                    active
                      ? 'bg-[var(--ds-primary-soft)] text-[var(--ds-primary)]'
                      : 'bg-black/5 dark:bg-white/10 text-[var(--ds-fg-muted)]',
                  )}
                >
                  {item.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
};
