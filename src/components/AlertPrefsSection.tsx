'use client';

import { useEffect, useState } from 'react';
import { readAlertPrefs, writeAlertPrefs, type AlertPrefs } from '@/lib/alert-prefs';
import { t } from '@/lib/i18n';

export function AlertPrefsSection() {
  const [prefs, setPrefs] = useState<AlertPrefs>({ sound: true, vibration: true });

  // localStorage only exists on the client, so read it after hydration.
  useEffect(() => {
    setPrefs(readAlertPrefs());
  }, []);

  function toggle(key: keyof AlertPrefs) {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    writeAlertPrefs(next);
  }

  return (
    <section className="rounded-2xl border border-line bg-card p-4 space-y-3">
      <h2 className="text-xs font-bold uppercase tracking-wider text-muted">{t('Ses ve Titreşim')}</h2>
      {(
        [
          ['sound', t('Ses'), t('Dinlenme bitiş sesi ve rekor sesi')],
          ['vibration', t('Titreşim'), t('Set işaretleme, dinlenme bitişi ve su hatırlatması')],
        ] as const
      ).map(([key, title, hint]) => (
        <label key={key} className="flex items-center justify-between gap-3">
          <span className="text-xs font-bold text-fg">
            {title}
            <span className="block font-normal text-muted">{hint}</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={prefs[key]}
            onChange={() => toggle(key)}
            className="h-5 w-5 shrink-0 accent-blue-500"
          />
        </label>
      ))}
    </section>
  );
}