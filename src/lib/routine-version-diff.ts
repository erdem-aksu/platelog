import { msg, localeTag, t } from './i18n';
import type { Routine } from './types';
import type { RoutineVersionSnapshot } from './queries';

export interface RoutineVersionDiffItem {
  key: string;
  kind: 'added' | 'removed' | 'changed';
  target: string;
  detail: string;
}

type VersionExercise = RoutineVersionSnapshot['exercises'][number];
type CurrentExercise = Routine['exercises'][number];
type VersionSet = VersionExercise['sets'][number];
type CurrentSet = CurrentExercise['sets'][number];

const setTypeLabels = {
  normal: msg('Normal'),
  warmup: msg('Isınma'),
  dropset: msg('Drop set'),
  failure: msg('Tükeniş'),
} as const;

function formatNumber(value: number): string {
  return new Intl.NumberFormat(localeTag(), { maximumFractionDigits: 2 }).format(value);
}

function formatText(value: string | null): string {
  return value?.trim() ? value : '—';
}

function formatSetType(type: VersionSet['type']): string {
  return t(setTypeLabels[type]);
}

function formatReps(set: VersionSet | CurrentSet): string {
  if (set.rep_range_start !== null || set.rep_range_end !== null) {
    const start = set.rep_range_start === null ? '—' : formatNumber(set.rep_range_start);
    const end = set.rep_range_end === null ? '—' : formatNumber(set.rep_range_end);
    return t('{range} tekrar', { range: `${start}–${end}` });
  }
  return set.reps === null ? '—' : t('diff::{n} tekrar', { n: formatNumber(set.reps) });
}

function formatSetSummary(set: VersionSet | CurrentSet): string {
  const reps = formatReps(set);
  const parts = [
    set.weight_kg === null ? null : `${formatNumber(set.weight_kg)} kg`,
    reps === '—' ? null : reps,
    set.duration_seconds === null ? null : t('{n} sn', { n: formatNumber(set.duration_seconds) }),
    set.distance_meters === null ? null : `${formatNumber(set.distance_meters)} m`,
    set.custom_metric === null ? null : t('Özel: {n}', { n: formatNumber(set.custom_metric) }),
  ].filter((part): part is string => part !== null);
  return [formatSetType(set.type), ...parts].join(' · ');
}

function indexExercises<T extends { exercise_template_id: string }>(exercises: T[]) {
  const occurrences = new Map<string, number>();
  return exercises.map((exercise, index) => {
    const occurrence = occurrences.get(exercise.exercise_template_id) ?? 0;
    occurrences.set(exercise.exercise_template_id, occurrence + 1);
    return {
      exercise,
      index,
      key: `${exercise.exercise_template_id}:${occurrence}`,
    };
  });
}

function getSetChanges(
  previous: VersionSet | CurrentSet,
  current: VersionSet | CurrentSet,
  setIndex: number
): string | null {
  const fields: Array<{ label: string; previous: string; current: string }> = [
    {
      label: t('Tür'),
      previous: formatSetType(previous.type),
      current: formatSetType(current.type),
    },
    {
      label: t('Ağırlık'),
      previous: previous.weight_kg === null ? '—' : `${formatNumber(previous.weight_kg)} kg`,
      current: current.weight_kg === null ? '—' : `${formatNumber(current.weight_kg)} kg`,
    },
    { label: t('Tekrar'), previous: formatReps(previous), current: formatReps(current) },
    {
      label: t('Süre'),
      previous:
        previous.duration_seconds === null ? '—' : t('{n} sn', { n: formatNumber(previous.duration_seconds) }),
      current:
        current.duration_seconds === null ? '—' : t('{n} sn', { n: formatNumber(current.duration_seconds) }),
    },
    {
      label: t('Mesafe'),
      previous:
        previous.distance_meters === null ? '—' : `${formatNumber(previous.distance_meters)} m`,
      current:
        current.distance_meters === null ? '—' : `${formatNumber(current.distance_meters)} m`,
    },
    {
      label: t('Özel ölçüm'),
      previous: previous.custom_metric === null ? '—' : formatNumber(previous.custom_metric),
      current: current.custom_metric === null ? '—' : formatNumber(current.custom_metric),
    },
  ];
  const changes = fields
    .filter((field) => field.previous !== field.current)
    .map((field) => `${field.label}: ${field.previous} → ${field.current}`);
  return changes.length > 0
    ? t('{n}. set · {changes}', { n: setIndex + 1, changes: changes.join('; ') })
    : null;
}

export function compareRoutineVersionToCurrent(
  previous: RoutineVersionSnapshot,
  current: Routine
): RoutineVersionDiffItem[] {
  const changes: RoutineVersionDiffItem[] = [];
  const addChange = (item: RoutineVersionDiffItem) => changes.push(item);

  if (previous.title !== current.title) {
    addChange({
      key: 'routine-title',
      kind: 'changed',
      target: t('Rutin adı'),
      detail: `${previous.title} → ${current.title}`,
    });
  }
  if (previous.notes !== current.notes) {
    addChange({
      key: 'routine-notes',
      kind: 'changed',
      target: t('Rutin notu'),
      detail: `${formatText(previous.notes)} → ${formatText(current.notes)}`,
    });
  }

  const previousExercises = indexExercises(previous.exercises);
  const currentExercises = indexExercises(current.exercises);
  const currentByKey = new Map(currentExercises.map((item) => [item.key, item]));
  const previousByKey = new Map(previousExercises.map((item) => [item.key, item]));

  for (const previousItem of previousExercises) {
    const currentItem = currentByKey.get(previousItem.key);
    const title =
      previousItem.exercise.title ||
      currentItem?.exercise.title ||
      previousItem.exercise.exercise_template_id;
    if (!currentItem) {
      addChange({
        key: `exercise-removed:${previousItem.key}`,
        kind: 'removed',
        target: title,
        detail: t('Hareket kaldırıldı.'),
      });
      continue;
    }

    if (previousItem.index !== currentItem.index) {
      addChange({
        key: `exercise-order:${previousItem.key}`,
        kind: 'changed',
        target: title,
        detail: t('Sıra: {from} → {to}', {
          from: previousItem.index + 1,
          to: currentItem.index + 1,
        }),
      });
    }
    if (previousItem.exercise.notes !== currentItem.exercise.notes) {
      addChange({
        key: `exercise-notes:${previousItem.key}`,
        kind: 'changed',
        target: title,
        detail: t('Not: {from} → {to}', {
          from: formatText(previousItem.exercise.notes),
          to: formatText(currentItem.exercise.notes),
        }),
      });
    }
    if (previousItem.exercise.rest_seconds !== currentItem.exercise.rest_seconds) {
      addChange({
        key: `exercise-rest:${previousItem.key}`,
        kind: 'changed',
        target: title,
        detail: t('Dinlenme: {from} sn → {to} sn', {
          from: previousItem.exercise.rest_seconds,
          to: currentItem.exercise.rest_seconds,
        }),
      });
    }
    if (
      (previousItem.exercise.superset_id !== null) !==
      (currentItem.exercise.superset_id !== null)
    ) {
      addChange({
        key: `exercise-superset:${previousItem.key}`,
        kind: 'changed',
        target: title,
        detail: t('Süperset: {from} → {to}', {
          from: t(previousItem.exercise.superset_id === null ? 'Hayır' : 'Evet'),
          to: t(currentItem.exercise.superset_id === null ? 'Hayır' : 'Evet'),
        }),
      });
    }

    const sharedSetCount = Math.min(
      previousItem.exercise.sets.length,
      currentItem.exercise.sets.length
    );
    for (let index = 0; index < sharedSetCount; index++) {
      const detail = getSetChanges(
        previousItem.exercise.sets[index],
        currentItem.exercise.sets[index],
        index
      );
      if (detail) {
        addChange({
          key: `set-changed:${previousItem.key}:${index}`,
          kind: 'changed',
          target: title,
          detail,
        });
      }
    }
    for (let index = sharedSetCount; index < previousItem.exercise.sets.length; index++) {
      addChange({
        key: `set-removed:${previousItem.key}:${index}`,
        kind: 'removed',
        target: title,
        detail: t('{n}. set kaldırıldı ({summary}).', {
          n: index + 1,
          summary: formatSetSummary(previousItem.exercise.sets[index]),
        }),
      });
    }
    for (let index = sharedSetCount; index < currentItem.exercise.sets.length; index++) {
      addChange({
        key: `set-added:${previousItem.key}:${index}`,
        kind: 'added',
        target: title,
        detail: t('{n}. set eklendi ({summary}).', {
          n: index + 1,
          summary: formatSetSummary(currentItem.exercise.sets[index]),
        }),
      });
    }
  }

  for (const currentItem of currentExercises) {
    if (previousByKey.has(currentItem.key)) continue;
    addChange({
      key: `exercise-added:${currentItem.key}`,
      kind: 'added',
      target: currentItem.exercise.title || currentItem.exercise.exercise_template_id,
      detail: t('{n} set ile hareket eklendi.', { n: currentItem.exercise.sets.length }),
    });
  }

  return changes;
}
