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
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    const modalId = nextModalId++;
    const state = {
      ...(window.history.state && typeof window.history.state === 'object'
        ? window.history.state
        : {}),
      [MODAL_HISTORY_KEY]: modalId,
    };
    window.history.pushState(state, '', window.location.href);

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

      const currentState = window.history.state as Record<string, unknown> | null;
      if (currentState?.[MODAL_HISTORY_KEY] === modalId) {
        // Closed programmatically (X/backdrop/button): remove its history
        // entry so a later Back press does not land on a stale modal entry.
        window.history.back();
      }
    };
  }, [enabled]);
}
