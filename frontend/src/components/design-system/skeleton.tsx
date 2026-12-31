import React from 'react';
import { cn } from '../../lib/utils';

export const Skeleton: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  ...props
}) => <div className={cn('ds-skeleton rounded-lg', className)} {...props} />;

export const SkeletonCard: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn('ds-card p-5 space-y-3', className)}>
    <div className="flex items-center justify-between">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-8 w-8 rounded-xl" />
    </div>
    <Skeleton className="h-7 w-28" />
    <Skeleton className="h-3 w-36" />
  </div>
);

export const SkeletonTable: React.FC<{ rows?: number; cols?: number; className?: string }> = ({
  rows = 5,
  cols = 5,
  className,
}) => (
  <div className={cn('ds-card overflow-hidden', className)}>
    <div className="px-5 py-3.5 border-b border-[var(--ds-border)] bg-[var(--ds-surface-muted)]/60 flex items-center gap-4">
      {Array.from({ length: cols }).map((_, idx) => (
        <Skeleton key={idx} className="h-3 flex-1 max-w-[140px]" />
      ))}
    </div>
    <div className="divide-y divide-[var(--ds-border)]">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div key={rIdx} className="px-5 py-4 flex items-center gap-4">
          {Array.from({ length: cols }).map((__, cIdx) => (
            <Skeleton
              key={cIdx}
              className={cn('h-3.5 flex-1', cIdx === 0 ? 'max-w-[180px]' : 'max-w-[120px]')}
            />
          ))}
        </div>
      ))}
    </div>
  </div>
);
