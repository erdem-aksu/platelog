'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  Dumbbell,
  History,
  Link2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useProfile } from './ProfileProvider';
import { useDialog } from './DialogProvider';
import { ExercisePickerModal } from './ExercisePickerModal';
import { ExerciseDetailModal } from './ExerciseDetailModal';
import { RoutineHeatmapCard } from './RoutineHeatmapCard';
import { AutoResizeTextarea } from './AutoResizeTextarea';
import { ExercisePlateStrip } from './ExercisePlateStrip';
import { PlateCalculatorModal } from './PlateCalculatorModal';
import { RoutineVersionHistoryModal } from './RoutineVersionHistoryModal';
import { getSetMetricsMode, getSupersetStyle, getWorkingSetNumbers } from '@/lib/labels';
import type { ExerciseTemplate, Routine, SetType } from '@/lib/types';
import { apiFetch } from '@/lib/api-client';
import { t } from '@/lib/i18n';
import { WEEKDAY_CHIPS, normalizeWeekdays, weekdaysFromTitle } from '@/lib/routine-day';

interface EditableSet {
  key: string;
  type: SetType;
  weight_kg: string;
  reps: string;
  rep_range_start: string;
  rep_range_end: string;
  duration_seconds: string;
  distance_meters: string;
}

interface EditableExercise {
  key: string;
  exercise_template_id: string;
  title: string;
  type: string;
  primary_muscle_group: string;
  secondary_muscle_groups: string[];
  equipment: string;
  thumbnail_url: string | null;
  notes: string;
  rest_seconds: number;
  superset_id: number | null;
  repMode: 'reps' | 'range';
  sets: EditableSet[];
}

const SET_TYPES: SetType[] = ['normal', 'warmup', 'dropset', 'failure'];
const REST_OPTIONS = [0, 30, 45, 60, 75, 90, 120, 180];

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function toEditableExercises(routine: Routine): EditableExercise[] {
  return routine.exercises.map((exercise) => {
    const hasRange = exercise.sets.some(
      (set) => set.rep_range_start !== null || set.rep_range_end !== null
    );
    return {
      key: uid(),
      exercise_template_id: exercise.exercise_template_id,
      title: exercise.title || t('Egzersiz'),
      type: exercise.type || 'weight_reps',
      primary_muscle_group: exercise.primary_muscle_group || 'other',
      secondary_muscle_groups: exercise.secondary_muscle_groups || [],
      equipment: exercise.equipment || 'other',
      thumbnail_url: exercise.thumbnail_url || null,
      notes: exercise.notes || '',
      rest_seconds: exercise.rest_seconds ?? 60,
      superset_id: exercise.superset_id ?? null,
      repMode: hasRange ? 'range' : 'reps',
      sets: exercise.sets.map((set) => ({
        key: uid(),
        type: set.type || 'normal',
        weight_kg: set.weight_kg !== null ? String(set.weight_kg) : '',
        reps: set.reps !== null ? String(set.reps) : '',
        rep_range_start: set.rep_range_start !== null ? String(set.rep_range_start) : '',
        rep_range_end: set.rep_range_end !== null ? String(set.rep_range_end) : '',
        duration_seconds: set.duration_seconds !== null ? String(set.duration_seconds) : '',
        distance_meters: set.distance_meters !== null ? String(set.distance_meters) : '',
      })),
    };
  });
}

export function RoutineEditor({ routineId }: { routineId?: string }) {
  const router = useRouter();
  const { toast } = useDialog();
  const { activeProfileId } = useProfile();

  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  // null until a chip is tapped or a saved routine loads: a new routine follows the day names in its title.
  const [pickedWeekdays, setPickedWeekdays] = useState<number[] | null>(null);
  const weekdays = pickedWeekdays ?? weekdaysFromTitle(title);
  const [exercises, setExercises] = useState<EditableExercise[]>([]);
  const [loading, setLoading] = useState(Boolean(routineId));
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [detailExId, setDetailExId] = useState<string | null>(null);
  const [repMenuIdx, setRepMenuIdx] = useState<number | null>(null);
  const [plateCalcOpen, setPlateCalcOpen] = useState(false);
  const [plateCalcWeight, setPlateCalcWeight] = useState<number>(40);
  const [plateCalcBarId, setPlateCalcBarId] = useState<string>('barbell');
  const [historyOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    if (!routineId) return;
    setLoading(true);
    apiFetch(`/api/routines/${encodeURIComponent(routineId)}`)
      .then((r) => r.json())
      .then((data: { routine?: Routine }) => {
        if (!data.routine) return;
        const r = data.routine;
        setTitle(r.title);
        setNotes(r.notes || '');
        setPickedWeekdays(r.weekdays);
        setExercises(toEditableExercises(r));
      })
      .finally(() => setLoading(false));
  }, [routineId]);

  function addExercises(picked: ExerciseTemplate[]) {
    setExercises((prev) => [
      ...prev,
      ...picked.map((ex) => ({
        key: uid(),
        exercise_template_id: ex.id,
        title: ex.title,
        type: ex.type,
        primary_muscle_group: ex.primary_muscle_group || 'other',
        secondary_muscle_groups: ex.secondary_muscle_groups || [],
        equipment: ex.equipment || 'other',
        thumbnail_url: ex.thumbnail_url,
        notes: '',
        rest_seconds: 60,
        superset_id: null,
        repMode: 'reps' as const,
        sets: [
          {
            key: uid(),
            type: 'normal' as SetType,
            weight_kg: '',
            reps: ex.type === 'duration' ? '' : '10',
            rep_range_start: '',
            rep_range_end: '',
            duration_seconds: ex.type === 'duration' ? '30' : '',
            distance_meters: '',
          },
        ],
      })),
    ]);
  }

  function setExerciseRepMode(exIdx: number, mode: 'reps' | 'range') {
    setRepMenuIdx(null);
    setExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx || ex.repMode === mode) return ex;
        return {
          ...ex,
          repMode: mode,
          sets: ex.sets.map((s) => {
            if (mode === 'range') {
              return {
                ...s,
                rep_range_start: s.rep_range_start !== '' ? s.rep_range_start : s.reps,
                rep_range_end: s.rep_range_end,
              };
            }
            return {
              ...s,
              reps: s.reps !== '' ? s.reps : s.rep_range_start || s.rep_range_end,
            };
          }),
        };
      })
    );
  }

  function moveExercise(idx: number, dir: -1 | 1) {
    setExercises((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  }

  function removeExercise(idx: number) {
    setExercises((prev) => prev.filter((_, i) => i !== idx));
  }

  function toggleSuperset(exIdx: number) {
    setExercises((prev) => {
      if (prev.length < 2) return prev;
      const cur = prev[exIdx];
      if (cur.superset_id !== null) {
        const oldId = cur.superset_id;
        const next = prev.map((e, i) => (i === exIdx ? { ...e, superset_id: null } : e));
        const remaining = next.filter((e) => e.superset_id === oldId);
        if (remaining.length === 1) {
          return next.map((e) => (e.superset_id === oldId ? { ...e, superset_id: null } : e));
        }
        return next;
      }
      const partnerIdx = exIdx + 1 < prev.length ? exIdx + 1 : exIdx - 1;
      const partner = prev[partnerIdx];
      const maxId = prev.reduce((m, e) => Math.max(m, e.superset_id ?? 0), 0);
      const targetId = partner.superset_id ?? maxId + 1;
      return prev.map((e, i) =>
        i === exIdx || i === partnerIdx ? { ...e, superset_id: targetId } : e
      );
    });
  }

  function addSet(exIdx: number) {
    setExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            last
              ? { ...last, key: uid(), type: 'normal' }
              : {
                  key: uid(),
                  type: 'normal',
                  weight_kg: '',
                  reps: '10',
                  rep_range_start: '',
                  rep_range_end: '',
                  duration_seconds: '',
                  distance_meters: '',
                },
          ],
        };
      })
    );
  }

  function removeSet(exIdx: number, setIdx: number) {
    setExercises((prev) =>
      prev.map((ex, i) =>
        i === exIdx ? { ...ex, sets: ex.sets.filter((_, si) => si !== setIdx) } : ex
      )
    );
  }

  function cycleSetType(exIdx: number, setIdx: number) {
    setExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, si) => {
            if (si !== setIdx) return s;
            const nextType = SET_TYPES[(SET_TYPES.indexOf(s.type) + 1) % SET_TYPES.length];
            return { ...s, type: nextType };
          }),
        };
      })
    );
  }

  function updateSetField(
    exIdx: number,
    setIdx: number,
    field: keyof EditableSet,
    value: string
  ) {
    setExercises((prev) =>
      prev.map((ex, i) =>
        i === exIdx
          ? {
              ...ex,
              sets: ex.sets.map((s, si) => (si === setIdx ? { ...s, [field]: value } : s)),
            }
          : ex
      )
    );
  }

  async function handleSave() {
    if (!title.trim()) {
      toast(t('Lütfen bir rutin başlığı gir.'), 'warning');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        profile_id: activeProfileId,
        title: title.trim(),
        weekdays,
        notes: notes.trim() || null,
        exercises: exercises.map((ex) => ({
          exercise_template_id: ex.exercise_template_id,
          notes: ex.notes.trim() || null,
          rest_seconds: ex.rest_seconds,
          superset_id: ex.superset_id,
          sets: ex.sets.map((s) => {
            const isRange = ex.repMode === 'range';
            const rrStart =
              isRange && s.rep_range_start !== '' ? Number(s.rep_range_start) : null;
            const rrEnd = isRange && s.rep_range_end !== '' ? Number(s.rep_range_end) : null;
            return {
              type: s.type,
              weight_kg: s.weight_kg !== '' ? Number(s.weight_kg) : null,
              reps: isRange ? null : s.reps !== '' ? Number(s.reps) : null,
              rep_range_start: rrStart,
              rep_range_end: rrEnd,
              duration_seconds: s.duration_seconds !== '' ? Number(s.duration_seconds) : null,
              distance_meters: s.distance_meters !== '' ? Number(s.distance_meters) : null,
            };
          }),
        })),
      };

      const url = routineId ? `/api/routines/${encodeURIComponent(routineId)}` : '/api/routines';
      const method = routineId ? 'PUT' : 'POST';
      const res = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json();
        toast(err.error || t('Kaydetme başarısız.'), 'error');
        return;
      }
      if (!routineId) {
        const data = await res.json();
        const createdRoutineId = data.routine?.id;
        if (typeof createdRoutineId !== 'string' || !createdRoutineId) {
          toast(t('Oluşturulan rutin bilgisi alınamadı.'), 'error');
          return;
        }
        router.replace(`/routines/edit?id=${encodeURIComponent(createdRoutineId)}`);
      }
      toast(routineId ? t('Rutin güncellendi.') : t('Yeni rutin oluşturuldu.'), 'success');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="p-6 text-center text-sm text-muted">{t('Rutin yükleniyor...')}</div>;
  }

  return (
    <div className="pb-12">
      {repMenuIdx !== null && (
        <div
          className="fixed inset-0 z-20"
          onClick={() => setRepMenuIdx(null)}
        />
      )}

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-nav px-4 py-3 backdrop-blur-md">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-xl p-2 text-fg-secondary hover:bg-subtle"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-base font-bold text-fg">
          {routineId ? t('Rutini Düzenle') : t('Yeni Rutin')}
        </h1>
        <div className="flex items-center gap-2">
          {routineId && (
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              disabled={saving}
              aria-label={t('Rutin sürüm geçmişi')}
              title={t('Sürüm geçmişi')}
              className="rounded-xl p-2 text-fg-secondary hover:bg-subtle disabled:opacity-50"
            >
              <History className="h-5 w-5" />
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? '...' : t('Kaydet')}
          </button>
        </div>
      </header>

      <div className="space-y-4 p-4">
        <div className="space-y-2.5 rounded-2xl border border-line bg-card p-4">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('Rutin Başlığı (ör. Salı - İtiş)')}
            className="w-full rounded-xl border border-line bg-input px-3 py-2.5 text-base font-semibold text-fg outline-none focus:border-accent"
          />
          <AutoResizeTextarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t('Rutin genel notu (opsiyonel)')}
            className="w-full rounded-xl border border-line bg-input px-3 py-2 text-xs leading-relaxed text-fg-secondary outline-none focus:border-accent"
          />
          <div className="space-y-1.5 pt-0.5">
            <div className="text-[11px] font-semibold text-muted">{t('Antrenman günleri')}</div>
            <div className="grid grid-cols-7 gap-1.5" role="group" aria-label={t('Antrenman günleri')}>
              {WEEKDAY_CHIPS.map(({ day, label }) => {
                const on = weekdays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      setPickedWeekdays(normalizeWeekdays(on ? weekdays.filter((d) => d !== day) : [...weekdays, day]))
                    }
                    className={`rounded-lg py-2 text-xs font-bold transition-colors ${
                      on ? 'bg-accent text-white' : 'bg-subtle text-fg-secondary'
                    }`}
                  >
                    {t(label)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Muscle Heatmap & Routine Summary */}
        <RoutineHeatmapCard exercises={exercises} />

        {exercises.map((ex, exIdx) => {
          const mode = getSetMetricsMode(ex.type);
          const img = ex.thumbnail_url;
          const showsRepsHeader = mode === 'weight_reps' || mode === 'reps_only';
          const ss = getSupersetStyle(ex.superset_id);

          return (
            <div
              key={ex.key}
              style={ss ? { borderLeftColor: ss.border, borderLeftWidth: '4px' } : undefined}
              className="rounded-2xl border border-line bg-card p-3.5 space-y-3"
            >
              {ss && (
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${ss.badgeBg} ${ss.badgeText}`}
                  >
                    <Link2 className="h-3 w-3" />
                    {t('Süperset {letter}', { letter: ss.letter })}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setDetailExId(ex.exercise_template_id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-line bg-white flex items-center justify-center">
                    {img ? (
                      <img src={img} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <Dumbbell className="h-4 w-4 text-slate-400" />
                    )}
                  </div>
                  <span className="truncate text-sm font-bold text-accent-text">{ex.title}</span>
                </button>
                <div className="flex items-center gap-1">
                  {exercises.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => toggleSuperset(exIdx)}
                      className={`rounded-lg p-1.5 ${
                        ss ? `${ss.badgeBg} ${ss.badgeText}` : 'bg-subtle text-muted hover:text-fg'
                      }`}
                      title={ss ? t('Süpersetten Çıkar') : t('Sonrakiyle Süperset Yap')}
                    >
                      <Link2 className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => moveExercise(exIdx, -1)}
                    className="rounded-lg bg-subtle p-1.5 text-muted hover:text-fg"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveExercise(exIdx, 1)}
                    className="rounded-lg bg-subtle p-1.5 text-muted hover:text-fg"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeExercise(exIdx)}
                    className="rounded-lg bg-red-500/10 p-1.5 text-red-500 hover:bg-red-500/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <AutoResizeTextarea
                value={ex.notes}
                onChange={(e) =>
                  setExercises((prev) =>
                    prev.map((item, i) =>
                      i === exIdx ? { ...item, notes: e.target.value } : item
                    )
                  )
                }
                placeholder={t('Hareket notu & [Plakalar (...)]')}
                className="w-full rounded-xl border border-line bg-input px-3 py-2 text-xs leading-relaxed text-fg-secondary outline-none focus:border-accent"
              />

              <div className="flex items-center justify-between text-xs">
                <span className="text-muted">{t('Dinlenme Süresi:')}</span>
                <select
                  value={ex.rest_seconds}
                  onChange={(e) =>
                    setExercises((prev) =>
                      prev.map((item, i) =>
                        i === exIdx ? { ...item, rest_seconds: Number(e.target.value) } : item
                      )
                    )
                  }
                  className="rounded-lg border border-line bg-input px-2.5 py-1 text-xs text-accent-text"
                >
                  {REST_OPTIONS.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec === 0 ? t('dinlenme::Kapalı') : t('{n} sn', { n: sec })}
                    </option>
                  ))}
                </select>
              </div>

              {mode === 'weight_reps' && (
                <ExercisePlateStrip
                  title={ex.title}
                  notes={ex.notes}
                  equipment={ex.equipment}
                  weights={ex.sets
                    .map((st) => Number(st.weight_kg))
                    .filter((w) => Number.isFinite(w) && w > 0)}
                  onOpenCalculator={(w, b) => {
                    setPlateCalcWeight(w);
                    setPlateCalcBarId(b);
                    setPlateCalcOpen(true);
                  }}
                />
              )}

              {/* Sets Table */}
              <div className="space-y-1.5">
                <div className="relative grid grid-cols-12 items-center gap-1.5 px-1 text-[10px] font-bold uppercase text-muted">
                  <div className="col-span-2 text-center">Set</div>
                  {mode === 'weight_reps' && (
                    <>
                      <div className="col-span-4 text-center">KG</div>
                      <div className="col-span-5 flex justify-center">
                        <button
                          type="button"
                          onClick={() => setRepMenuIdx(repMenuIdx === exIdx ? null : exIdx)}
                          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase text-fg-secondary hover:bg-subtle hover:text-fg"
                        >
                          <span>{ex.repMode === 'range' ? t('TEKRAR ARALIĞI') : t('TEKRAR')}</span>
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                  {mode === 'reps_only' && (
                    <div className="col-span-9 flex justify-center">
                      <button
                        type="button"
                        onClick={() => setRepMenuIdx(repMenuIdx === exIdx ? null : exIdx)}
                        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase text-fg-secondary hover:bg-subtle hover:text-fg"
                      >
                        <span>{ex.repMode === 'range' ? t('TEKRAR ARALIĞI') : t('TEKRAR')}</span>
                        <ChevronDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                  {mode === 'duration' && (
                    <div className="col-span-9 text-center">{t('Süre (sn)')}</div>
                  )}
                  {mode === 'distance_duration' && (
                    <>
                      <div className="col-span-4 text-center">{t('Metre')}</div>
                      <div className="col-span-5 text-center">{t('Süre (sn)')}</div>
                    </>
                  )}
                  <div className="col-span-1" />

                  {/* Anchored Popover Menu */}
                  {showsRepsHeader && repMenuIdx === exIdx && (
                    <div className="absolute right-4 top-7 z-30 w-56 rounded-2xl border border-line bg-card p-3 shadow-2xl normal-case">
                      <div className="mb-2.5 text-xs font-semibold text-fg">
                        {t('Egzersiz Tekrarı Seçenekleri')}
                      </div>
                      <div className="space-y-2">
                        <button
                          type="button"
                          onClick={() => setExerciseRepMode(exIdx, 'range')}
                          className={`w-full rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                            ex.repMode === 'range'
                              ? 'border-accent bg-accent-soft text-accent-text'
                              : 'border-line bg-card text-fg hover:bg-subtle'
                          }`}
                        >
                          {t('Tekrar Aralığı')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setExerciseRepMode(exIdx, 'reps')}
                          className={`w-full rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                            ex.repMode === 'reps'
                              ? 'border-accent bg-accent-soft text-accent-text'
                              : 'border-line bg-card text-fg hover:bg-subtle'
                          }`}
                        >
                          {t('Tekrar')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {ex.sets.map((s, setIdx) => {
                  const badge =
                    s.type === 'warmup'
                      ? 'W'
                      : s.type === 'dropset'
                        ? 'D'
                        : s.type === 'failure'
                          ? 'F'
                          : String(getWorkingSetNumbers(ex.sets)[setIdx]);
                  return (
                    <div key={s.key} className="grid grid-cols-12 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => cycleSetType(exIdx, setIdx)}
                        className={`col-span-2 rounded-lg py-2 text-xs font-bold ${
                          s.type === 'warmup'
                            ? 'bg-amber-500/15 text-amber-500'
                            : s.type === 'dropset'
                              ? 'bg-purple-500/15 text-purple-500'
                              : s.type === 'failure'
                                ? 'bg-red-500/15 text-red-500'
                                : 'bg-subtle text-fg'
                        }`}
                      >
                        {badge}
                      </button>

                      {mode === 'weight_reps' && (
                        <>
                          <input
                            type="number"
                            step="0.25"
                            inputMode="decimal"
                            value={s.weight_kg}
                            onChange={(e) =>
                              updateSetField(exIdx, setIdx, 'weight_kg', e.target.value)
                            }
                            placeholder="-"
                            className="col-span-4 rounded-lg border border-line bg-input py-2 text-center text-sm font-medium text-fg outline-none focus:border-accent"
                          />
                          {ex.repMode === 'range' ? (
                            <div className="col-span-5 flex items-center gap-1">
                              <input
                                type="number"
                                inputMode="numeric"
                                value={s.rep_range_start}
                                onChange={(e) =>
                                  updateSetField(exIdx, setIdx, 'rep_range_start', e.target.value)
                                }
                                placeholder="Min"
                                className="w-full rounded-lg border border-line bg-input py-2 text-center text-sm font-medium text-fg outline-none focus:border-accent"
                              />
                              <span className="text-muted">-</span>
                              <input
                                type="number"
                                inputMode="numeric"
                                value={s.rep_range_end}
                                onChange={(e) =>
                                  updateSetField(exIdx, setIdx, 'rep_range_end', e.target.value)
                                }
                                placeholder="Max"
                                className="w-full rounded-lg border border-line bg-input py-2 text-center text-sm font-medium text-fg outline-none focus:border-accent"
                              />
                            </div>
                          ) : (
                            <input
                              type="number"
                              inputMode="numeric"
                              value={s.reps}
                              onChange={(e) =>
                                updateSetField(exIdx, setIdx, 'reps', e.target.value)
                              }
                              placeholder="-"
                              className="col-span-5 rounded-lg border border-line bg-input py-2 text-center text-sm font-medium text-fg outline-none focus:border-accent"
                            />
                          )}
                        </>
                      )}

                      {mode === 'reps_only' && (
                        ex.repMode === 'range' ? (
                          <div className="col-span-9 flex items-center gap-1.5">
                            <input
                              type="number"
                              inputMode="numeric"
                              value={s.rep_range_start}
                              onChange={(e) =>
                                updateSetField(exIdx, setIdx, 'rep_range_start', e.target.value)
                              }
                              placeholder="Min"
                              className="w-full rounded-lg border border-line bg-input py-2 text-center text-sm font-medium text-fg outline-none focus:border-accent"
                            />
                            <span className="text-muted">-</span>
                            <input
                              type="number"
                              inputMode="numeric"
                              value={s.rep_range_end}
                              onChange={(e) =>
                                updateSetField(exIdx, setIdx, 'rep_range_end', e.target.value)
                              }
                              placeholder="Max"
                              className="w-full rounded-lg border border-line bg-input py-2 text-center text-sm font-medium text-fg outline-none focus:border-accent"
                            />
                          </div>
                        ) : (
                          <input
                            type="number"
                            inputMode="numeric"
                            value={s.reps}
                            onChange={(e) =>
                              updateSetField(exIdx, setIdx, 'reps', e.target.value)
                            }
                            placeholder="-"
                            className="col-span-9 rounded-lg border border-line bg-input py-2 text-center text-sm font-medium text-fg outline-none focus:border-accent"
                          />
                        )
                      )}

                      {mode === 'duration' && (
                        <input
                          type="number"
                          inputMode="numeric"
                          value={s.duration_seconds}
                          onChange={(e) =>
                            updateSetField(exIdx, setIdx, 'duration_seconds', e.target.value)
                          }
                          placeholder={t('sn')}
                          className="col-span-9 rounded-lg border border-line bg-input py-2 text-center text-sm font-medium text-fg outline-none focus:border-accent"
                        />
                      )}

                      {mode === 'distance_duration' && (
                        <>
                          <input
                            type="number"
                            inputMode="decimal"
                            value={s.distance_meters}
                            onChange={(e) =>
                              updateSetField(exIdx, setIdx, 'distance_meters', e.target.value)
                            }
                            placeholder="m"
                            className="col-span-4 rounded-lg border border-line bg-input py-2 text-center text-sm font-medium text-fg outline-none focus:border-accent"
                          />
                          <input
                            type="number"
                            inputMode="numeric"
                            value={s.duration_seconds}
                            onChange={(e) =>
                              updateSetField(exIdx, setIdx, 'duration_seconds', e.target.value)
                            }
                            placeholder={t('sn')}
                            className="col-span-5 rounded-lg border border-line bg-input py-2 text-center text-sm font-medium text-fg outline-none focus:border-accent"
                          />
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => removeSet(exIdx, setIdx)}
                        className="col-span-1 flex items-center justify-center py-2 text-muted hover:text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => addSet(exIdx)}
                className="w-full rounded-xl bg-subtle py-2 text-xs font-semibold text-fg hover:opacity-90"
              >
                {t('+ Set Ekle')}
              </button>
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-strong bg-card py-4 text-sm font-bold text-accent-text hover:border-accent"
        >
          <Plus className="h-5 w-5" />
          {t('Hareket Ekle')}
        </button>
      </div>

      <ExercisePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={addExercises}
      />
      <ExerciseDetailModal
        exerciseId={detailExId}
        profileId={activeProfileId}
        onClose={() => setDetailExId(null)}
      />
      <PlateCalculatorModal
        open={plateCalcOpen}
        initialWeight={plateCalcWeight}
        initialBarId={plateCalcBarId}
        onClose={() => setPlateCalcOpen(false)}
      />
      {routineId && historyOpen && (
        <RoutineVersionHistoryModal
          routineId={routineId}
          onClose={() => setHistoryOpen(false)}
          onRestored={(routine) => {
            setTitle(routine.title);
            setNotes(routine.notes || '');
            setPickedWeekdays(routine.weekdays);
            setExercises(toEditableExercises(routine));
            setHistoryOpen(false);
          }}
        />
      )}
    </div>
  );
}
