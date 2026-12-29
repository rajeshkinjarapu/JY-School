import React from 'react';
import * as AlertDialogPrimitive from '@radix-ui/react-alert-dialog';
import { AlertTriangle } from 'lucide-react';
import { cn } from '../../lib/utils';
import { buttonVariants } from './button';

export const AlertDialog = AlertDialogPrimitive.Root;
export const AlertDialogTrigger = AlertDialogPrimitive.Trigger;
export const AlertDialogPortal = AlertDialogPrimitive.Portal;

export const AlertDialogOverlay = React.forwardRef<
  React.ComponentRef<typeof AlertDialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <AlertDialogPrimitive.Overlay
    ref={ref}
    className={cn(
      'fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm animate-[fadeIn_0.15s_ease-out]',
      className
    )}
    {...props}
  />
));
AlertDialogOverlay.displayName = 'AlertDialogOverlay';

export const AlertDialogContent = React.forwardRef<
  React.ComponentRef<typeof AlertDialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Content>
>(({ className, ...props }, ref) => (
  <AlertDialogPortal>
    <AlertDialogOverlay />
    <AlertDialogPrimitive.Content
      ref={ref}
      className={cn(
        'fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 animate-[scaleIn_0.18s_ease-out] focus:outline-none',
        className
      )}
      {...props}
    />
  </AlertDialogPortal>
));
AlertDialogContent.displayName = 'AlertDialogContent';

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'default' | 'destructive';
  onConfirm: () => void | Promise<void>;
}

/**
 * Accessible replacement for browser window.confirm() popups.
 */
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onOpenChange,
  title,
  description,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'destructive',
  onConfirm,
}) => (
  <AlertDialog open={open} onOpenChange={onOpenChange}>
    <AlertDialogContent>
      <div className="flex items-start gap-3.5">
        <div
          className={cn(
            'w-10 h-10 rounded-2xl flex items-center justify-center shrink-0',
            variant === 'destructive'
              ? 'bg-rose-50 text-rose-600 ring-1 ring-rose-200'
              : 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200'
          )}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <AlertDialogPrimitive.Title className="text-base font-black text-slate-900">
            {title}
          </AlertDialogPrimitive.Title>
          <AlertDialogPrimitive.Description className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed">
            {description}
          </AlertDialogPrimitive.Description>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2.5 mt-6 pt-4 border-t border-slate-100">
        <AlertDialogPrimitive.Cancel
          className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'px-4 h-9')}
        >
          {cancelText}
        </AlertDialogPrimitive.Cancel>
        <AlertDialogPrimitive.Action
          onClick={() => {
            void onConfirm();
          }}
          className={cn(
            buttonVariants({
              variant: variant === 'destructive' ? 'destructive' : 'default',
              size: 'sm',
            }),
            'px-4 h-9'
          )}
        >
          {confirmText}
        </AlertDialogPrimitive.Action>
      </div>
    </AlertDialogContent>
  </AlertDialog>
);
