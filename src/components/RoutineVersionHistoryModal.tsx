'use client';

import { useEffect, useState } from 'react';
import { History, RotateCcw, X } from 'lucide-react';
import { useDialog } from './DialogProvider';
import { ViewportPortal } from '@/components/ViewportPortal';
import { apiFetch } from '@/lib/api-client';
import { t } from '@/lib/i18n';
import { formatDateTime } from '@/lib/labels';
import type { RoutineVersionDetails, RoutineVersionSummary } from '@/lib/queries';
import {
  compareRoutineVersionToCurrent,
  type RoutineVersionDiffItem,
} from '@/lib/routine-version-diff';
import type { Routine } from '@/lib/types';

interface RoutineVersionHistoryModalProps {
  routineId: string;
  onClose: () => void;
  onRestored: (routine: Routine) => void;
}

export function RoutineVersionHistoryModal({
  routineId,
  onClose,
  onRestored,
}: RoutineVersionHistoryModalProps) {
  const { confirm, toast } = useDialog();
  const [versions, setVersions] = useState<RoutineVersionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [restoringId, setRestoringId] = useState<number | null>(null);
  const [comparingId, setComparingId] = useState<number | null>(null);
  const [comparison, setComparison] = useState<{
    versionId: number;
    changes: RoutineVersionDiffItem[];
    currentUpdatedAt: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch(`/api/routines/${encodeURIComponent(routineId)}/versions`, { cache: 'no-store' })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || t('Sürüm geçmişi yüklenemedi.'));
        if (active) setVersions(data.versions || []);
      })
      .catch((err: unknown) => {
        if (active) toast(err instanceof Error ? err.message : t('Sürüm geçmişi yüklenemedi.'), 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [routineId, toast]);

  async function handleCompare(version: RoutineVersionSummary) {
    if (comparison?.versionId === version.id) {
      setComparison(null);
      return;
    }

    setComparingId(version.id);
    try {
      const [versionResponse, routineResponse] = await Promise.all([
        apiFetch(
          `/api/routines/${encodeURIComponent(routineId)}/versions?version_id=${version.id}`,
          { cache: 'no-store' }
        ),
        apiFetch(`/api/routines/${encodeURIComponent(routineId)}`, { cache: 'no-store' }),
      ]);
      const versionData = await versionResponse.json() as {
        version?: RoutineVersionDetails;
        error?: string;
      };
      const routineData = await routineResponse.json() as {
        routine?: Routine;
        error?: string;
      };
      if (!versionResponse.ok || !versionData.version) {
        throw new Error(versionData.error || t('Karşılaştırılacak sürüm yüklenemedi.'));
      }
      if (!routineResponse.ok || !routineData.routine) {
        throw new Error(routineData.error || t('Mevcut rutin yüklenemedi.'));
      }

      setComparison({
        versionId: version.id,
        changes: compareRoutineVersionToCurrent(
          versionData.version.snapshot,
          routineData.routine
        ),
        currentUpdatedAt: routineData.routine.updated_at,
      });
    } catch (err) {
      toast(err instanceof Error ? err.message : t('Rutin karşılaştırılamadı.'), 'error');
    } finally {
      setComparingId(null);
    }
  }

  async function handleRestore(version: RoutineVersionSummary) {
    const approved = await confirm({
      title: t('Rutin sürümünü geri yükle'),
      message: t('"{title}" sürümü geri yüklenecek. Mevcut rutin de geçmişe kaydedilir.', { title: version.title }),
      confirmLabel: t('Geri Yükle'),
      tone: 'primary',
    });
    if (!approved) return;

    setRestoringId(version.id);
    try {
      const res = await apiFetch(`/api/routines/${encodeURIComponent(routineId)}/versions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ version_id: version.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.routine) {
        toast(data.error || t('Rutin sürümü geri yüklenemedi.'), 'error');
        return;
      }
      onRestored(data.routine);
      toast(t('Rutin sürümü geri yüklendi.'), 'success');
    } catch {
      toast(t('Rutin sürümü geri yüklenemedi.'), 'error');
    } finally {
      setRestoringId(null);
    }
  }

  return (
    <ViewportPortal
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 sm:items-center sm:p-4"
      onBackClose={onClose}
    >
      <div className="flex max-h-[85%] w-full max-w-md flex-col rounded-t-2xl border border-line bg-card shadow-xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-accent-text" />
            <h2 className="text-sm font-bold text-fg">{t('Rutin sürüm geçmişi')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-subtle p-2 text-fg-secondary"
            aria-label={t('Kapat')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-4">
          {loading ? (
            <div className="py-8 text-center text-sm text-muted">{t('Geçmiş yükleniyor...')}</div>
          ) : versions.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted">{t('Henüz kayıtlı eski sürüm yok.')}</div>
          ) : (
            <div className="space-y-2">
              {versions.map((version) => (
                <div
                  key={version.id}
                  className="rounded-xl border border-line bg-subtle p-3"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-fg">{version.title}</div>
                      <div className="mt-0.5 text-xs text-muted">
                        {t('Sürüm {n}', { n: version.version_number })} · {formatDateTime(version.created_at)} ·{' '}
                        {t('{n} hareket', { n: version.exercise_count })}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        disabled={comparingId !== null || restoringId !== null}
                        onClick={() => handleCompare(version)}
                        className="rounded-lg border border-line px-2.5 py-2 text-xs font-semibold text-fg-secondary disabled:opacity-50"
                      >
                        {comparingId === version.id
                          ? '...'
                          : comparison?.versionId === version.id
                            ? t('Farkları gizle')
                            : t('Farkları gör')}
                      </button>
                      <button
                        type="button"
                        disabled={restoringId !== null || comparingId !== null}
                        onClick={() => handleRestore(version)}
                        className="inline-flex items-center gap-1 rounded-lg bg-accent-soft px-2.5 py-2 text-xs font-semibold text-accent-text disabled:opacity-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        {restoringId === version.id ? '...' : t('Geri yükle')}
                      </button>
                    </div>
                  </div>
                  {comparison?.versionId === version.id && (
                    <div className="mt-3 border-t border-line pt-3">
                      <div className="mb-3 text-xs text-muted">
                        {t('Sürüm {n} → mevcut rutin', { n: version.version_number })} ·{' '}
                        {formatDateTime(comparison.currentUpdatedAt)}
                      </div>
                      {comparison.changes.length === 0 ? (
                        <p className="rounded-lg border border-line bg-card p-3 text-sm text-muted">
                          {t('Bu sürümle mevcut rutin arasında fark yok.')}
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {comparison.changes.map((change) => {
                            const styles = {
                              added: 'border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-300',
                              removed: 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300',
                              changed: 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300',
                            }[change.kind];
                            const label = {
                              added: t('Eklendi'),
                              removed: t('Kaldırıldı'),
                              changed: t('Değişti'),
                            }[change.kind];
                            return (
                              <div
                                key={change.key}
                                className="flex flex-col gap-1 rounded-lg border border-line bg-card p-3 sm:flex-row sm:items-start sm:gap-3"
                              >
                                <span className={`w-fit shrink-0 rounded px-2 py-0.5 text-xs font-semibold ${styles}`}>
                                  {label}
                                </span>
                                <div className="min-w-0">
                                  <div className="text-sm font-semibold text-fg">{change.target}</div>
                                  <div className="break-words text-sm text-fg-secondary">{change.detail}</div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ViewportPortal>
  );
}