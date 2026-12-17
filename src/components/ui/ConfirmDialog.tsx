import { useEffect, useId, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Loader2, Trash2 } from 'lucide-react';
import { Button } from './Button';
import { cn } from '../../lib/cn';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  /** "danger" styles the confirm button with the danger color (e.g. discard / delete) */
  variant?: 'primary' | 'danger';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'primary',
  loading = false,
  onConfirm,
  onCancel,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();

  // Focus management + scroll lock
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape' && !loading) {
      e.stopPropagation();
      onCancel();
      return;
    }
    if (e.key !== 'Tab') return;

    // Simple focus trap
    const nodes = dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
    if (!nodes || nodes.length === 0) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[10050] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-heading/50"
        aria-hidden="true"
        onClick={loading ? undefined : onCancel}
      />
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className="relative w-full max-w-md rounded-xl border border-border bg-surface p-5 shadow-lg outline-none sm:p-6"
      >
        <h2 id={titleId} className="text-base font-semibold text-heading sm:text-lg">
          {title}
        </h2>
        {description && (
          <p id={descId} className="mt-2 text-sm text-body">
            {description}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={loading}
            className="w-full sm:w-auto"
          >
            {cancelText}
          </Button>
          <Button type="button"
            leftIcon={
              loading ? <Loader2 className="size-4 animate-spin" />
                : variant === 'danger' ? <Trash2 className="size-4" />
                  : <CheckCircle2 className="size-4" />
            }
            onClick={onConfirm} disabled={loading}
            className={cn('w-full sm:w-auto', variant === 'danger' && 'bg-danger hover:bg-danger/90 border-danger text-primary-text')}>
            {confirmText}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
};