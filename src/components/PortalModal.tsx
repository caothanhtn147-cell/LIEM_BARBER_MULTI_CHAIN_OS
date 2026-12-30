import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface PortalModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
  portalId?: string;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const PortalModal: React.FC<PortalModalProps> = ({
  open,
  title,
  onClose,
  children,
  footer,
  maxWidthClass = 'max-w-lg',
  portalId,
}) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      id={portalId}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Đóng nền"
        onClick={onClose}
        className="no-print fixed inset-0 bg-black/75 cursor-default"
      />
      <div
        ref={dialogRef}
        className={`relative z-10 modal-enter w-full ${maxWidthClass} max-h-[94dvh] flex flex-col bg-heritage-walnut border border-heritage-brass/30 rounded-t-2xl sm:rounded-2xl overflow-hidden text-heritage-ivory`}
      >
        <div className="no-print flex items-center justify-between gap-3 px-5 py-4 border-b border-heritage-ivory/10 bg-heritage-leather shrink-0">
          <h2 className="font-display text-lg font-bold text-heritage-ivory truncate">{title}</h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="btn-tactile inline-flex items-center justify-center w-11 h-11 rounded-xl border border-heritage-ivory/15 bg-heritage-walnut text-heritage-ivory hover:border-heritage-brass"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {footer && (
          <div className="no-print px-5 py-3.5 pb-safe border-t border-heritage-ivory/10 bg-heritage-leather shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
