import React from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '../../lib/utils';

export const Label: React.FC<React.LabelHTMLAttributes<HTMLLabelElement>> = ({
  className,
  ...props
}) => (
  <label
    className={cn('block text-xs font-medium text-[var(--ds-fg)] mb-1.5', className)}
    {...props}
  />
);

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type = 'text', ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      'flex h-9 w-full rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] px-3 py-1.5 text-sm text-[var(--ds-fg)] placeholder:text-[var(--ds-fg-subtle)] shadow-[var(--ds-shadow-xs)] transition-colors focus-visible:outline-none focus-visible:border-[var(--ds-primary)] focus-visible:ring-2 focus-visible:ring-[var(--ds-ring)] disabled:cursor-not-allowed disabled:opacity-50',
      className,
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[88px] w-full rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface)] px-3 py-2 text-sm text-[var(--ds-fg)] placeholder:text-[var(--ds-fg-subtle)] shadow-[var(--ds-shadow-xs)] transition-colors focus-visible:outline-none focus-visible:border-[var(--ds-primary)] focus-visible:ring-2 focus-visible:ring-[var(--ds-ring)] disabled:cursor-not-allowed disabled:opacity-50 resize-y',
      className,
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export interface SearchInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  onClear?: () => void;
  shortcut?: string;
}

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  ({ className, value, onClear, shortcut, ...props }, ref) => {
    const hasValue = Boolean(value && String(value).length > 0);
    return (
      <div className={cn('relative flex items-center', className)}>
        <Search className="pointer-events-none absolute left-3 w-4 h-4 text-[var(--ds-fg-subtle)]" />
        <Input
          ref={ref}
          value={value}
          className={cn('pl-9', (hasValue || shortcut) && 'pr-12')}
          {...props}
        />
        {hasValue && onClear ? (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            className="absolute right-2.5 p-1 rounded-md text-[var(--ds-fg-subtle)] hover:text-[var(--ds-fg)] hover:bg-[var(--ds-surface-muted)] transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : shortcut ? (
          <kbd className="pointer-events-none absolute right-2.5 hidden sm:inline-flex items-center rounded-md border border-[var(--ds-border)] bg-[var(--ds-surface-muted)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--ds-fg-muted)]">
            {shortcut}
          </kbd>
        ) : null}
      </div>
    );
  },
);
SearchInput.displayName = 'SearchInput';
