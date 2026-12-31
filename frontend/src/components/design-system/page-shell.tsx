import React from 'react';
import { Menu, PanelLeft } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface SaaSPageHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  breadcrumb?: React.ReactNode;
  actions?: React.ReactNode;
  showDesktopSidebarToggle?: boolean;
  sticky?: boolean;
  className?: string;
}

/**
 * Clean Lovable/Linear-style page header replacing heavy dark navy bars on new/upgraded pages.
 * Automatically hides inside the App Module Icon Studio phone simulator (?embed=1).
 */
export const SaaSPageHeader: React.FC<SaaSPageHeaderProps> = ({
  title,
  subtitle,
  icon,
  badge,
  breadcrumb,
  actions,
  showDesktopSidebarToggle = false,
  sticky = false,
  className,
}) => {
  const isPhoneEmbed =
    typeof window !== 'undefined' &&
    (new URLSearchParams(window.location.search).get('embed') === '1' ||
      window.name === 'jy-phone-preview');
  if (isPhoneEmbed) return null;

  return (
    <header
      className={cn(
        'border-b border-[var(--ds-border)] bg-[var(--ds-surface)]/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8 py-3.5 print:hidden shrink-0',
        sticky && 'sticky top-0 z-20',
        className,
      )}
    >
      <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('toggleSidebar'))}
            aria-label="Open menu"
            className="lg:hidden mt-0.5 sm:mt-0 p-1.5 -ml-1 rounded-lg border border-[var(--ds-border)] bg-[var(--ds-surface)] text-[var(--ds-fg-muted)] hover:text-[var(--ds-fg)] hover:bg-[var(--ds-surface-muted)] transition-colors cursor-pointer shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>

          {showDesktopSidebarToggle && (
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('toggleDesktopSidebar'))}
              title="Show / Hide Navigation Sidebar"
              aria-label="Show / Hide Navigation Sidebar"
              className="hidden lg:inline-flex p-1.5 rounded-lg border border-[var(--ds-border)] bg-[var(--ds-surface)] text-[var(--ds-fg-muted)] hover:text-[var(--ds-fg)] hover:bg-[var(--ds-surface-muted)] transition-colors cursor-pointer shrink-0"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
          )}

          {icon && (
            <div className="w-9 h-9 rounded-xl bg-[var(--ds-primary-soft)] text-[var(--ds-primary)] border border-[var(--ds-primary)]/15 flex items-center justify-center shrink-0">
              {icon}
            </div>
          )}

          <div className="min-w-0">
            {breadcrumb && (
              <div className="text-[11px] font-medium text-[var(--ds-fg-muted)] mb-0.5 truncate">
                {breadcrumb}
              </div>
            )}
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-[var(--ds-fg)] truncate">
                {title}
              </h1>
              {badge}
            </div>
            {subtitle && (
              <p className="mt-0.5 text-xs sm:text-[13px] text-[var(--ds-fg-muted)] truncate">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {actions && (
          <div className="flex items-center gap-2 flex-wrap shrink-0 justify-end sm:justify-start">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
};

export interface PageContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: 'default' | 'wide' | 'full';
}

const sizeClasses: Record<NonNullable<PageContainerProps['size']>, string> = {
  default: 'max-w-[1280px]',
  wide: 'max-w-[1440px]',
  full: 'max-w-none',
};

export const PageContainer: React.FC<PageContainerProps> = ({
  size = 'wide',
  className,
  ...props
}) => (
  <div
    className={cn(
      'mx-auto w-full px-4 sm:px-6 lg:px-8 py-5',
      sizeClasses[size],
      className,
    )}
    {...props}
  />
);
