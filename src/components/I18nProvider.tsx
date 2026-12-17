'use client';

import React, { Fragment, useEffect, useLayoutEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { activateLocale, t, type Locale } from '@/lib/i18n';

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [locale, setLocaleState] = useState<Locale>('tr');

  useLayoutEffect(() => {
    const next = activateLocale();
    document.documentElement.lang = next;
    setLocaleState(next);
  }, []);

  useEffect(() => {
    delete document.documentElement.dataset.i18nPending;
    if (locale === 'tr') return;
    // Static metadata is Turkish; Next can write several <title> tags and re-add them.
    const title = t('PlateLog — Antrenman & Beslenme Takip');
    const apply = () => {
      document.querySelectorAll('title').forEach((el) => {
        if (el.textContent !== title) el.textContent = title;
      });
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [locale, pathname]);

  return <Fragment key={locale}>{children}</Fragment>;
}
