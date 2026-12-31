import React from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  compact?: boolean;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  compact = false,
  className,
}) => {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-[var(--ds-border-strong)] bg-[var(--ds-surface-muted)]/40',
        compact ? 'px-4 py-8' : 'px-6 py-12',
        className,
      )}
    >
      <div className="w-11 h-11 rounded-2xl bg-[var(--ds-surface)] border border-[var(--ds-border)] shadow-[var(--ds-shadow-xs)] flex items-center justify-center text-[var(--ds-fg-muted)] mb-3.5">
        {icon ?? <Inbox className="w-5 h-5" />}
      </div>
      <h4 className="text-sm font-semibold text-[var(--ds-fg)]">{title}</h4>
      {description && (
        <p className="mt-1 max-w-sm text-xs text-[var(--ds-fg-muted)] leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-4 flex items-center gap-2 flex-wrap justify-center">{action}</div>}
    </div>
  );
};
