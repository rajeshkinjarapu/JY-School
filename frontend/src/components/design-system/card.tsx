import React from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AnimatedNumber } from './animated-number';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, interactive = false, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(interactive ? 'ds-card-interactive' : 'ds-card', className)}
      {...props}
    />
  ),
);
Card.displayName = 'Card';

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  ...props
}) => <div className={cn('px-5 pt-5 pb-3', className)} {...props} />;

export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({
  className,
  ...props
}) => (
  <h3
    className={cn('text-sm font-semibold tracking-tight text-[var(--ds-fg)]', className)}
    {...props}
  />
);

export const CardDescription: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({
  className,
  ...props
}) => (
  <p className={cn('mt-0.5 text-xs text-[var(--ds-fg-muted)] leading-relaxed', className)} {...props} />
);

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  ...props
}) => <div className={cn('px-5 pb-5', className)} {...props} />;

export const CardFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  ...props
}) => (
  <div
    className={cn(
      'flex items-center justify-between gap-3 px-5 py-3.5 border-t border-[var(--ds-border)]',
      className,
    )}
    {...props}
  />
);

export type StatTone = 'primary' | 'success' | 'warning' | 'destructive' | 'info' | 'neutral';

const toneClasses: Record<StatTone, string> = {
  primary: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300',
  success: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
  warning: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
  destructive: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
  info: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300',
  neutral: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

export interface StatCardProps {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  format?: (val: number) => string;
  hint?: string;
  trend?: string;
  trendDirection?: 'up' | 'down' | 'neutral';
  icon?: React.ReactNode;
  tone?: StatTone;
  onClick?: () => void;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  prefix,
  suffix,
  decimals = 0,
  format,
  hint,
  trend,
  trendDirection = 'up',
  icon,
  tone = 'primary',
  onClick,
  className,
}) => {
  const isUp = trendDirection === 'up';
  const isDown = trendDirection === 'down';

  return (
    <Card
      interactive={Boolean(onClick)}
      onClick={onClick}
      className={cn('p-5', onClick && 'cursor-pointer', className)}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ds-fg-muted)]">
          {label}
        </span>
        {icon && (
          <div
            className={cn(
              'w-8 h-8 rounded-xl flex items-center justify-center shrink-0',
              toneClasses[tone],
            )}
          >
            {icon}
          </div>
        )}
      </div>

      <div className="mt-2.5 flex items-baseline justify-between gap-2 flex-wrap">
        <div className="text-2xl sm:text-[26px] font-bold tracking-tight text-[var(--ds-fg)] leading-none">
          <AnimatedNumber
            value={value}
            prefix={prefix}
            suffix={suffix}
            decimals={decimals}
            format={format}
          />
        </div>
        {trend && (
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ds-tabular',
              isUp && 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
              isDown && 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
              !isUp && !isDown && 'bg-[var(--ds-surface-muted)] text-[var(--ds-fg-muted)]',
            )}
          >
            {isUp && <TrendingUp className="w-3 h-3" />}
            {isDown && <TrendingDown className="w-3 h-3" />}
            {trend}
          </span>
        )}
      </div>

      {hint && (
        <p className="mt-2 text-xs text-[var(--ds-fg-muted)] truncate">{hint}</p>
      )}
    </Card>
  );
};
