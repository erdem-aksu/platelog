'use client';

import { useEffect, useRef } from 'react';

const MODAL_HISTORY_KEY = '__plateLogModalId';

let nextModalId = 1;

/**
 * Makes the Android system Back button close the currently open modal before
 * it can leave the PWA. Each mounted modal pushes a lightweight history
 * entry; a popstate for that entry closes the modal instead of navigating.
 */
export function useModalBackClose(onClose: () => void, enabled = true) {
  const onCloseRef = useRef(onClose);
  const pendingRemovalRef = useRef<{ modalId: number; timer: number } | null>(null);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    // React Strict Mode (dev) runs the effect, its cleanup and the effect again
    // in one go. Reuse the history entry then: `history.back()` is asynchronous,
    // so calling it in between would close the freshly reopened modal.
    const pending = pendingRemovalRef.current;
    pendingRemovalRef.current = null;
    let modalId: number;
    if (pending) {
      window.clearTimeout(pending.timer);
      modalId = pending.modalId;
    } else {
      modalId = nextModalId++;
      const state = {
        ...(window.history.state && typeof window.history.state === 'object'
          ? window.history.state
          : {}),
        [MODAL_HISTORY_KEY]: modalId,
      };
      window.history.pushState(state, '', window.location.href);
    }

    const pathAtMount = window.location.pathname;
    let closed = false;
    const closeFromBack = () => {
      if (closed) return;
      closed = true;
      onCloseRef.current();
    };

    const handlePopState = () => {
      if (closed) return;
      const currentState = window.history.state as Record<string, unknown> | null;
      if (currentState?.[MODAL_HISTORY_KEY] !== modalId) {
        // The entry pushed for this modal was popped (or covered by a newer
        // modal and then popped), so this back press belongs to the modal.
        closeFromBack();
      }
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      if (closed) return;
      closed = true;

      const timer = window.setTimeout(() => {
        pendingRemovalRef.current = null;
        const currentState = window.history.state as Record<string, unknown> | null;
        if (
          currentState?.[MODAL_HISTORY_KEY] === modalId &&
          window.location.pathname === pathAtMount
        ) {
          // Closed programmatically (X/backdrop/button): remove its history
          // entry so a later Back press does not land on a stale modal entry.
          // Skipped after a route change: popping would undo the navigation.
          window.history.back();
        }
      }, 0);
      pendingRemovalRef.current = { modalId, timer };
    };
  }, [enabled]);
}

/**
 * Resolves once an open modal's history entry has been popped (or after `timeoutMs`). Call it
 * before navigating away from a page whose modal is closing, so that the pending history.back()
 * cannot undo the route change. Resolves immediately when no modal entry is on top of the history.
 */
export function waitForModalHistoryToSettle(timeoutMs = 500): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  const state = window.history.state as Record<string, unknown> | null;
  if (!state || state[MODAL_HISTORY_KEY] === undefined) return Promise.resolve();
  return new Promise((resolve) => {
    const finish = () => {
      window.removeEventListener('popstate', finish);
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(finish, timeoutMs);
    window.addEventListener('popstate', finish);
  });
}
