'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Activity, ArrowDown, ArrowUp, Check, Edit3, MoreHorizontal, Play, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { ViewportPortal } from '@/components/ViewportPortal';
import { waitForModalHistoryToSettle } from '@/lib/use-modal-back-close';
import { t } from '@/lib/i18n';
import { WEEKDAY_CHIPS } from '@/lib/routine-day';
import type { Routine } from '@/lib/types';
import { formatLastSession, isSessionToday, type RoutineHistoryInfo } from './routine-history';

interface RoutineActions {
  routine: Routine;
  starting: boolean;
  history?: RoutineHistoryInfo;
  onStart: () => void;
  onSummary: () => void;
  onDelete: () => void;
}

function editHref(routine: Routine) {
  return `/routines/edit?id=${encodeURIComponent(routine.id)}`;
}

function totalSets(routine: Routine) {
  return routine.exercises.reduce((acc, e) => acc + e.sets.length, 0);
}

function WeekdayChips({ weekdays, today }: { weekdays: number[]; today: number }) {
  if (weekdays.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1">
      {WEEKDAY_CHIPS.filter((c) => weekdays.includes(c.day)).map((c) => (
        <span
          key={c.day}
          className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
            c.day === today ? 'bg-accent-soft text-accent-text' : 'bg-subtle text-fg-secondary'
          }`}
        >
          {t(c.label)}
        </span>
      ))}
    </div>
  );
}

function MoreButton({ routine, onSummary, onDelete }: Pick<RoutineActions, 'routine' | 'onSummary' | 'onDelete'>) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-xl bg-subtle p-2 text-fg-secondary hover:text-fg"
        title={t('Diğer İşlemler')}
        aria-label={t('{title}: diğer işlemler', { title: routine.title })}
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open && (
        <ViewportPortal
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center"
          onClick={close}
          onBackClose={close}
        >
          <div
            role="menu"
            aria-label={routine.title}
            className="w-full max-w-lg space-y-1 rounded-t-3xl border border-line bg-app p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="truncate px-2 pb-1 pt-1 text-sm font-extrabold text-fg">{routine.title}</div>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                close();
                onSummary();
              }}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-fg hover:bg-subtle"
            >
              <Activity className="h-4 w-4 text-accent-text" />
              {t('Özet & Isı Haritası')}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={async () => {
                close();
                // The modal pops its history entry after closing; navigating before that pop lands undoes the route change.
                await waitForModalHistoryToSettle();
                router.push(editHref(routine));
              }}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-fg hover:bg-subtle"
            >
              <Edit3 className="h-4 w-4 text-fg-secondary" />
              {t('Düzenle')}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                close();
                onDelete();
              }}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-red-500 hover:bg-subtle"
            >
              <Trash2 className="h-4 w-4" />
              {t('Sil')}
            </button>
          </div>
        </ViewportPortal>
      )}
    </>
  );
}

export function TodayRoutineCard({ routine, starting, history, onStart, onSummary, onDelete }: RoutineActions) {
  const doneToday = history?.lastStart ? isSessionToday(history.lastStart) : false;
  const lastLabel = !doneToday && history?.lastStart ? formatLastSession(history.lastStart) : null;
  const meta = [
    t('{n} hareket', { n: routine.exercises.length }),
    t('{n} set', { n: totalSets(routine) }),
    history?.typicalMinutes ? t('~{n} dk', { n: history.typicalMinutes }) : null,
  ].filter(Boolean);

  return (
    <div
      className={`space-y-3 rounded-2xl border bg-card p-4 shadow-xs ring-2 ${
        doneToday ? 'border-emerald-500/60 ring-emerald-500/20' : 'border-accent ring-accent/25'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <button type="button" onClick={onSummary} className="min-w-0 flex-1 text-left">
          {doneToday ? (
            <span className="mb-1 inline-flex items-center gap-1 rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              <Check className="h-3 w-3" strokeWidth={3} />
              {t('Bugün tamamlandı')}
            </span>
          ) : (
            <span className="mb-1 inline-block rounded-md bg-accent px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              {t('Bugün')}
            </span>
          )}
          <h3 className="text-lg font-extrabold leading-snug text-fg">{routine.title}</h3>
          <div className="mt-0.5 text-xs text-muted">
            {meta.join(' • ')}
            {lastLabel && <span className="text-fg-secondary"> • {lastLabel}</span>}
          </div>
        </button>
        <div className="flex shrink-0 items-center gap-1">
          <Link
            href={editHref(routine)}
            className="rounded-xl bg-subtle p-2 text-fg-secondary hover:text-fg"
            title={t('Düzenle')}
          >
            <Edit3 className="h-4 w-4" />
          </Link>
          <MoreButton routine={routine} onSummary={onSummary} onDelete={onDelete} />
        </div>
      </div>

      {routine.exercises.length > 0 && (
        <div className="space-y-1 text-xs text-muted">
          {routine.exercises.slice(0, 4).map((ex, i) => (
            <div key={ex.id ?? i} className="flex items-center justify-between gap-2 truncate">
              <span className="truncate">
                {ex.sets.length}× {ex.title}
              </span>
              {ex.sets[0]?.weight_kg ? <span className="shrink-0 opacity-80">{ex.sets[0].weight_kg} kg</span> : null}
            </div>
          ))}
          {routine.exercises.length > 4 && (
            <div className="text-[11px] opacity-75">{t('+{n} hareket daha...', { n: routine.exercises.length - 4 })}</div>
          )}
        </div>
      )}

      <button
        type="button"
        disabled={starting}
        onClick={onStart}
        className={`flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-base font-bold transition-transform active:scale-[0.99] disabled:opacity-60 ${
          doneToday
            ? 'border border-emerald-500/50 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10'
            : 'bg-accent text-white'
        }`}
      >
        <Play className="h-5 w-5 fill-current" />
        {starting ? t('Hazırlanıyor...') : doneToday ? t('Tekrar Başlat') : t('Antrenmanı Başlat')}
      </button>
    </div>
  );
}

interface RoutineRowProps extends RoutineActions {
  today: number;
  reorder?: { canUp: boolean; canDown: boolean; onUp: () => void; onDown: () => void };
}

export function RoutineRow({ routine, starting, history, today, reorder, onStart, onSummary, onDelete }: RoutineRowProps) {
  const isToday = routine.weekdays.includes(today);
  const doneToday = !reorder && history?.lastStart ? isSessionToday(history.lastStart) : false;
  const lastLabel = !reorder && history?.lastStart ? formatLastSession(history.lastStart) : null;

  return (
    <div
      className={`flex items-center gap-2 rounded-2xl border bg-card px-3.5 py-3 shadow-xs ${
        isToday ? 'border-accent/60' : 'border-line'
      }`}
    >
      <button type="button" onClick={onSummary} className="min-w-0 flex-1 space-y-1 text-left">
        <div className="flex items-center gap-1.5">
          {isToday && (
            <span className="shrink-0 rounded-md bg-accent px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              {t('Bugün')}
            </span>
          )}
          {doneToday && (
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              <Check className="h-3 w-3" strokeWidth={3} />
              {t('Tamamlandı')}
            </span>
          )}
          <h3 className="truncate text-sm font-bold text-fg">{routine.title}</h3>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <WeekdayChips weekdays={routine.weekdays} today={today} />
          <span className="text-[11px] text-muted">
            {t('{n} hareket', { n: routine.exercises.length })}
            {lastLabel && ` • ${lastLabel}`}
          </span>
        </div>
      </button>

      <div className="flex shrink-0 items-center gap-1">
        {reorder ? (
          <>
            <button
              type="button"
              disabled={!reorder.canUp}
              onClick={reorder.onUp}
              className="rounded-xl bg-subtle p-2 text-fg disabled:opacity-30"
              title={t('Yukarı Taşı')}
            >
              <ArrowUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={!reorder.canDown}
              onClick={reorder.onDown}
              className="rounded-xl bg-subtle p-2 text-fg disabled:opacity-30"
              title={t('Aşağı Taşı')}
            >
              <ArrowDown className="h-4 w-4" />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={starting}
              onClick={onStart}
              aria-label={t('{title} rutinini başlat', { title: routine.title })}
              className="inline-flex items-center gap-1 rounded-xl border border-accent/50 px-3 py-2 text-xs font-bold text-accent-text transition-colors hover:bg-accent-soft disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {starting ? '...' : t('Başlat')}
            </button>
            <MoreButton routine={routine} onSummary={onSummary} onDelete={onDelete} />
          </>
        )}
      </div>
    </div>
  );
}
