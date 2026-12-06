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
  normal: 'Normal',
  warmup: 'Isınma',
  dropset: 'Drop set',
  failure: 'Tükeniş',
} as const;

function formatNumber(value: number): string {
  return new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 }).format(value);
}

function formatText(value: string | null): string {
  return value?.trim() ? value : '—';
}

function formatSetType(type: VersionSet['type']): string {
  return setTypeLabels[type];
}

function formatReps(set: VersionSet | CurrentSet): string {
  if (set.rep_range_start !== null || set.rep_range_end !== null) {
    const start = set.rep_range_start === null ? '—' : formatNumber(set.rep_range_start);
    const end = set.rep_range_end === null ? '—' : formatNumber(set.rep_range_end);
    return `${start}–${end} tekrar`;
  }
  return set.reps === null ? '—' : `${formatNumber(set.reps)} tekrar`;
}

function formatSetSummary(set: VersionSet | CurrentSet): string {
  const reps = formatReps(set);
  const parts = [
    set.weight_kg === null ? null : `${formatNumber(set.weight_kg)} kg`,
    reps === '—' ? null : reps,
    set.duration_seconds === null ? null : `${formatNumber(set.duration_seconds)} sn`,
    set.distance_meters === null ? null : `${formatNumber(set.distance_meters)} m`,
    set.custom_metric === null ? null : `Özel: ${formatNumber(set.custom_metric)}`,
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
      label: 'Tür',
      previous: formatSetType(previous.type),
      current: formatSetType(current.type),
    },
    {
      label: 'Ağırlık',
      previous: previous.weight_kg === null ? '—' : `${formatNumber(previous.weight_kg)} kg`,
      current: current.weight_kg === null ? '—' : `${formatNumber(current.weight_kg)} kg`,
    },
    { label: 'Tekrar', previous: formatReps(previous), current: formatReps(current) },
    {
      label: 'Süre',
      previous:
        previous.duration_seconds === null ? '—' : `${formatNumber(previous.duration_seconds)} sn`,
      current:
        current.duration_seconds === null ? '—' : `${formatNumber(current.duration_seconds)} sn`,
    },
    {
      label: 'Mesafe',
      previous:
        previous.distance_meters === null ? '—' : `${formatNumber(previous.distance_meters)} m`,
      current:
        current.distance_meters === null ? '—' : `${formatNumber(current.distance_meters)} m`,
    },
    {
      label: 'Özel ölçüm',
      previous: previous.custom_metric === null ? '—' : formatNumber(previous.custom_metric),
      current: current.custom_metric === null ? '—' : formatNumber(current.custom_metric),
    },
  ];
  const changes = fields
    .filter((field) => field.previous !== field.current)
    .map((field) => `${field.label}: ${field.previous} → ${field.current}`);
  return changes.length > 0 ? `${setIndex + 1}. set · ${changes.join('; ')}` : null;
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
      target: 'Rutin adı',
      detail: `${previous.title} → ${current.title}`,
    });
  }
  if (previous.notes !== current.notes) {
    addChange({
      key: 'routine-notes',
      kind: 'changed',
      target: 'Rutin notu',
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
        detail: 'Hareket kaldırıldı.',
      });
      continue;
    }

    if (previousItem.index !== currentItem.index) {
      addChange({
        key: `exercise-order:${previousItem.key}`,
        kind: 'changed',
        target: title,
        detail: `Sıra: ${previousItem.index + 1} → ${currentItem.index + 1}`,
      });
    }
    if (previousItem.exercise.notes !== currentItem.exercise.notes) {
      addChange({
        key: `exercise-notes:${previousItem.key}`,
        kind: 'changed',
        target: title,
        detail: `Not: ${formatText(previousItem.exercise.notes)} → ${formatText(currentItem.exercise.notes)}`,
      });
    }
    if (previousItem.exercise.rest_seconds !== currentItem.exercise.rest_seconds) {
      addChange({
        key: `exercise-rest:${previousItem.key}`,
        kind: 'changed',
        target: title,
        detail: `Dinlenme: ${previousItem.exercise.rest_seconds} sn → ${currentItem.exercise.rest_seconds} sn`,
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
        detail: `Süperset: ${previousItem.exercise.superset_id === null ? 'Hayır' : 'Evet'} → ${currentItem.exercise.superset_id === null ? 'Hayır' : 'Evet'}`,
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
        detail: `${index + 1}. set kaldırıldı (${formatSetSummary(previousItem.exercise.sets[index])}).`,
      });
    }
    for (let index = sharedSetCount; index < currentItem.exercise.sets.length; index++) {
      addChange({
        key: `set-added:${previousItem.key}:${index}`,
        kind: 'added',
        target: title,
        detail: `${index + 1}. set eklendi (${formatSetSummary(currentItem.exercise.sets[index])}).`,
      });
    }
  }

  for (const currentItem of currentExercises) {
    if (previousByKey.has(currentItem.key)) continue;
    addChange({
      key: `exercise-added:${currentItem.key}`,
      kind: 'added',
      target: currentItem.exercise.title || currentItem.exercise.exercise_template_id,
      detail: `${currentItem.exercise.sets.length} set ile hareket eklendi.`,
    });
  }

  return changes;
}
