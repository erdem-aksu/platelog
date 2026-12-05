'use client';

import { useEffect, useState } from 'react';
import { History, RotateCcw, X } from 'lucide-react';
import { useDialog } from './DialogProvider';
import { ViewportPortal } from '@/components/ViewportPortal';
import { apiFetch } from '@/lib/api-client';
import { formatTurkishDate } from '@/lib/labels';
import type { RoutineVersionSummary } from '@/lib/queries';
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

  useEffect(() => {
    let active = true;
    apiFetch(`/api/routines/${encodeURIComponent(routineId)}/versions`, { cache: 'no-store' })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Sürüm geçmişi yüklenemedi.');
        if (active) setVersions(data.versions || []);
      })
      .catch((err: unknown) => {
        if (active) toast(err instanceof Error ? err.message : 'Sürüm geçmişi yüklenemedi.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [routineId, toast]);

  async function handleRestore(version: RoutineVersionSummary) {
    const approved = await confirm({
      title: 'Rutin sürümünü geri yükle',
      message: `"${version.title}" sürümü geri yüklenecek. Mevcut rutin de geçmişe kaydedilir.`,
      confirmLabel: 'Geri Yükle',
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
        toast(data.error || 'Rutin sürümü geri yüklenemedi.', 'error');
        return;
      }
      onRestored(data.routine);
      toast('Rutin sürümü geri yüklendi.', 'success');
    } catch {
      toast('Rutin sürümü geri yüklenemedi.', 'error');
    } finally {
      setRestoringId(null);
    }
  }

  return (
    <ViewportPortal className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 sm:items-center sm:p-4">
      <div className="flex max-h-[85%] w-full max-w-md flex-col rounded-t-2xl border border-line bg-card shadow-xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-accent-text" />
            <h2 className="text-sm font-bold text-fg">Rutin sürüm geçmişi</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-subtle p-2 text-fg-secondary"
            aria-label="Kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-4">
          {loading ? (
            <div className="py-8 text-center text-sm text-muted">Geçmiş yükleniyor...</div>
          ) : versions.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted">Henüz kayıtlı eski sürüm yok.</div>
          ) : (
            <div className="space-y-2">
              {versions.map((version) => (
                <div
                  key={version.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-subtle p-3"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-fg">{version.title}</div>
                    <div className="mt-0.5 text-xs text-muted">
                      Sürüm {version.version_number} · {formatTurkishDate(version.created_at)} ·{' '}
                      {version.exercise_count} hareket
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={restoringId !== null}
                    onClick={() => handleRestore(version)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-accent-soft px-2.5 py-2 text-xs font-semibold text-accent-text disabled:opacity-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {restoringId === version.id ? '...' : 'Geri yükle'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ViewportPortal>
  );
}