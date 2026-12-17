'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { ViewportPortal } from '@/components/ViewportPortal';
import { t } from '@/lib/i18n';

export type ToastTone = 'info' | 'success' | 'warning' | 'error';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
}

export interface ToastOptions {
  /** A button on the toast, e.g. "Undo"; tapping it runs onAction and closes the toast. */
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
  actionLabel?: string;
  onAction?: () => void;
}

interface ActiveConfirm extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

interface DialogContextValue {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  toast: (message: string, tone?: ToastTone, options?: ToastOptions) => void;
}

const DialogContext = createContext<DialogContextValue | null>(null);

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [confirmState, setConfirmState] = useState<ActiveConfirm | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextToastId = useRef(1);
  const timersRef = useRef<Map<number, number>>(new Map());

  const dismissToast = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, tone: ToastTone = 'info', options: ToastOptions = {}) => {
      const id = nextToastId.current++;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone, ...options }]);
      const timer = window.setTimeout(() => {
        timersRef.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, options.actionLabel ? 6000 : 4000);
      timersRef.current.set(id, timer);
    },
    []
  );

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState((prev) => {
        if (prev) prev.resolve(false);
        return { ...options, resolve };
      });
    });
  }, []);

  const handleConfirmResult = useCallback((result: boolean) => {
    setConfirmState((prev) => {
      if (prev) prev.resolve(result);
      return null;
    });
  }, []);

  useEffect(() => {
    if (!confirmState) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleConfirmResult(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmState, handleConfirmResult]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  return (
    <DialogContext.Provider value={{ confirm, toast }}>
      {children}

      {/* Floating Toasts */}
      {toasts.length > 0 && (
        <div
          className="pointer-events-none fixed left-3 right-3 bottom-[calc(10rem+env(safe-area-inset-bottom))] z-[80] mx-auto flex max-w-lg flex-col gap-2"
          role="status"
          aria-live="polite"
        >
          {toasts.map((item) => {
            const Icon =
              item.tone === 'success'
                ? CheckCircle2
                : item.tone === 'error'
                  ? AlertCircle
                  : item.tone === 'warning'
                    ? AlertTriangle
                    : Info;
            const style =
              item.tone === 'success'
                ? 'border-emerald-500/40 bg-card text-fg [&_.toast-icon]:text-emerald-500'
                : item.tone === 'error'
                  ? 'border-red-500/40 bg-card text-fg [&_.toast-icon]:text-red-500'
                  : item.tone === 'warning'
                    ? 'border-amber-500/40 bg-card text-fg [&_.toast-icon]:text-amber-500'
                    : 'border-accent/40 bg-card text-fg [&_.toast-icon]:text-accent-text';
            return (
              <div
                key={item.id}
                className={`pointer-events-auto flex items-start gap-2.5 rounded-2xl border px-3.5 py-3 shadow-xl backdrop-blur-md ${style}`}
              >
                <Icon className="toast-icon mt-0.5 h-4 w-4 shrink-0" />
                <div className="min-w-0 flex-1 text-xs font-semibold leading-relaxed">
                  {item.message}
                </div>
                {item.actionLabel && (
                  <button
                    type="button"
                    onClick={() => {
                      item.onAction?.();
                      dismissToast(item.id);
                    }}
                    className="shrink-0 rounded-lg bg-accent-soft px-3 py-1.5 text-xs font-extrabold text-accent-text active:scale-[0.97]"
                  >
                    {item.actionLabel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => dismissToast(item.id)}
                  className="rounded-lg p-1 text-muted hover:bg-subtle hover:text-fg"
                  aria-label={t('Kapat')}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmState && (
        <ViewportPortal
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => handleConfirmResult(false)}
          onBackClose={() => handleConfirmResult(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="platelog-confirm-title"
        >
          <div
            className="max-h-[90%] w-full max-w-md overflow-y-auto rounded-t-3xl border border-line bg-card p-5 space-y-4 shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                  confirmState.tone === 'danger'
                    ? 'bg-red-500/15 text-red-500'
                    : 'bg-accent-soft text-accent-text'
                }`}
              >
                {confirmState.tone === 'danger' ? (
                  <AlertTriangle className="h-5 w-5" />
                ) : (
                  <Info className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <h2 id="platelog-confirm-title" className="text-base font-extrabold text-fg">
                  {confirmState.title}
                </h2>
                <p className="text-xs leading-relaxed text-fg-secondary">
                  {confirmState.message}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleConfirmResult(false)}
                className="rounded-xl border border-line bg-subtle py-2.5 text-xs font-bold text-fg-secondary hover:text-fg active:scale-[0.99]"
              >
                {confirmState.cancelLabel || t('Vazgeç')}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmResult(true)}
                className={`rounded-xl py-2.5 text-xs font-extrabold text-white active:scale-[0.99] ${
                  confirmState.tone === 'danger'
                    ? 'bg-red-500 hover:bg-red-600'
                    : 'bg-accent hover:opacity-95'
                }`}
              >
                {confirmState.confirmLabel || t('Onayla')}
              </button>
            </div>
          </div>
        </ViewportPortal>
      )}
    </DialogContext.Provider>
  );
}

export function useDialog() {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error('useDialog must be used inside DialogProvider');
  return ctx;
}
