'use client';

import { useEffect } from 'react';
import { withBasePath } from '@/lib/api-client';

export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker
      .register(withBasePath('/sw.js'), { scope: withBasePath('/') })
      .then((reg) => reg.update().catch(() => {}))
      .catch(() => {
        // Service worker requires HTTPS or localhost
      });
  }, []);

  return null;
}
