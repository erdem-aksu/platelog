'use client';

import { useEffect, useState } from 'react';
import { HardDrive, RotateCcw, X } from 'lucide-react';
import { IS_BROWSER_STORAGE } from '@/lib/api-client';
import { getBrowserDbMeta, resetBrowserDbToClean } from '@/lib/browser-db';
import { t } from '@/lib/i18n';
import { useDialog } from '@/components/DialogProvider';
import { useProfile } from '@/components/ProfileProvider';

const DISMISS_KEY = 'platelog_browser_banner_dismissed';

export function BrowserModeBanner() {
  const { confirm, toast } = useDialog();
  const { refreshProfiles, saveDraft } = useProfile();
  const [dismissed, setDismissed] = useState(true);
  const [isDemoData, setIsDemoData] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!IS_BROWSER_STORAGE) return;
    try {
      const hidden = window.sessionStorage.getItem(DISMISS_KEY) === '1';
      setDismissed(hidden);
    } catch {
      setDismissed(false);
    }
    getBrowserDbMeta()
      .then((m) => setIsDemoData(m.isDemoData))
      .catch(() => {});
  }, []);

  if (!IS_BROWSER_STORAGE || dismissed) return null;

  function handleDismiss() {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore
    }
  }

  async function handleCleanStart() {
    const ok = await confirm({
      title: t('Temiz Başla'),
      message:
        t('Örnek rutinler, antrenmanlar, kilo ve beslenme kayıtları silinip yalnızca standart egzersiz ve besin kütüphaneleri ile boş bir profil oluşturulacak. Devam edilsin mi?'),
      confirmLabel: t('Temiz Başla'),
      tone: 'primary',
    });
    if (!ok) return;

    setBusy(true);
    try {
      await resetBrowserDbToClean();
      saveDraft(null);
      setIsDemoData(false);
      await refreshProfiles();
      toast(t('Temiz çalışma alanı hazırlandı.'), 'success');
      window.location.reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="border-b border-accent/25 bg-accent-soft/80 px-3 py-2 text-[11px] text-fg">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <HardDrive className="h-3.5 w-3.5 shrink-0 text-accent-text" />
          <span className="truncate font-medium">
            {isDemoData
              ? t('Tarayıcı Modu · Örnek veriler yüklü (yerel saklanır)')
              : t('Tarayıcı Modu · Veriler yalnızca bu cihazda saklanır')}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {isDemoData && (
            <button
              type="button"
              disabled={busy}
              onClick={handleCleanStart}
              className="inline-flex items-center gap-1 rounded-lg bg-accent px-2 py-1 text-[10px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              <RotateCcw className="h-3 w-3" />
              {busy ? '...' : t('Temiz Başla')}
            </button>
          )}
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={t('Bildirimi kapat')}
            className="rounded-lg p-1 text-muted hover:bg-subtle hover:text-fg"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
