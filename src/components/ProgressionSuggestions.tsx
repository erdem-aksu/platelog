'use client';

import { useEffect, useState } from 'react';
import { Check, TrendingUp } from 'lucide-react';
import { useDialog } from '@/components/DialogProvider';
import { apiFetch } from '@/lib/api-client';
import { msg, t } from '@/lib/i18n';
import type { AuditItem } from '@/lib/types';

/**
 * "Add weight next time" suggestions for a routine's latest session, shown on that session's detail page
 * (where the app lands after finishing a workout). Applying writes the weight into the routine.
 */
export function ProgressionSuggestions({
  profileId,
  routineId,
  workoutDate,
}: {
  profileId: string;
  routineId: string;
  /** YYYY-MM-DD of the workout shown; suggestions only belong to the routine's latest session. */
  workoutDate: string;
}) {
  const { toast } = useDialog();
  const [items, setItems] = useState<AuditItem[]>([]);
  const [applied, setApplied] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch(`/api/audit?profileId=${encodeURIComponent(profileId)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { items?: AuditItem[] } | null) => {
        if (cancelled) return;
        setItems(
          (data?.items ?? []).filter(
            (i) =>
              i.routine_id === routineId &&
              i.workout_date === workoutDate &&
              i.tag === msg('KİLO ARTIR') &&
              (i.recommended_weight_kg ?? 0) > i.workout_max_weight
          )
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [profileId, routineId, workoutDate]);

  async function apply(item: AuditItem) {
    setBusy(item.exercise_template_id);
    try {
      const res = await apiFetch('/api/audit/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          routine_id: item.routine_id,
          exercise_template_id: item.exercise_template_id,
          new_weight_kg: item.recommended_weight_kg,
        }),
      });
      if (!res.ok) throw new Error();
      setApplied((prev) => ({ ...prev, [item.exercise_template_id]: true }));
      toast(t('{title}: rutin {kg} kg olarak güncellendi.', { title: item.exercise_title, kg: item.recommended_weight_kg ?? 0 }), 'success');
    } catch {
      toast(t('Rutin güncellenemedi.'), 'error');
    } finally {
      setBusy(null);
    }
  }

  if (items.length === 0) return null;

  return (
    <section className="rounded-2xl border border-emerald-500/30 bg-card p-4 space-y-3 shadow-xs">
      <div className="flex items-center gap-2">
        <TrendingUp className="h-4 w-4 text-emerald-500" />
        <h2 className="text-sm font-bold text-fg">{t('Sonraki antrenman için kilo artırma önerisi')}</h2>
      </div>
      <p className="text-[11px] leading-snug text-muted">
        {t('Tüm setlerde tekrar tavanına ulaştın, bir adım artış öneriliyor.')}
      </p>
      <div className="divide-y divide-line">
        {items.map((item) => {
          const done = applied[item.exercise_template_id];
          return (
            <div key={item.exercise_template_id} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-fg">{item.exercise_title}</div>
                <div className="text-xs text-fg-secondary">
                  {item.workout_max_weight} kg → <span className="font-bold text-emerald-600 dark:text-emerald-400">{item.recommended_weight_kg} kg</span>
                  {item.recommended_pct ? <span className="text-muted"> {t('(+%{pct})', { pct: item.recommended_pct })}</span> : null}
                </div>
                {item.recommended_plate_hint && (
                  <div className="truncate text-[11px] text-muted">{item.recommended_plate_hint}</div>
                )}
              </div>
              <button
                type="button"
                disabled={done || busy !== null}
                onClick={() => apply(item)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
                  done ? 'bg-subtle text-emerald-600 dark:text-emerald-400' : 'bg-emerald-500 text-white disabled:opacity-60'
                }`}
              >
                {done ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> {t('Uygulandı')}
                  </>
                ) : busy === item.exercise_template_id ? (
                  t('Kaydediliyor...')
                ) : (
                  t('Rutine Uygula')
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
