'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Disc,
  Droplets,
  Dumbbell,
  Flame,
  Link2,
  MoreVertical,
  Plus,
  RefreshCw,
  SkipForward,
  Timer,
  Trash2,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import { useProfile } from '@/components/ProfileProvider';
import { ViewportPortal } from '@/components/ViewportPortal';
import { useDialog } from '@/components/DialogProvider';
import { ExercisePickerModal } from '@/components/ExercisePickerModal';
import { ExerciseDetailModal } from '@/components/ExerciseDetailModal';
import {
  RestTimerBar,
  playPrChime,
  playTimerChime,
  unlockTimerAudio,
} from '@/components/RestTimerBar';
import { AutoResizeTextarea } from '@/components/AutoResizeTextarea';
import { PlateCalculatorModal } from '@/components/PlateCalculatorModal';
import { ExercisePlateStrip } from '@/components/ExercisePlateStrip';
import { inferBarId } from '@/lib/plates';
import { estimateWorkoutCalories } from '@/lib/nutrition';
import {
  alignPreviousSets,
  calcEpley1RM,
  formatKg,
  getPreviousSetDelta,
  getSetMetricsMode,
  getSupersetStyle,
  getWorkingSetNumbers,
  safeUuid,
} from '@/lib/labels';
import type { ActiveWorkoutDraft, AuditItem, ExercisePR, ExerciseTemplate, SetType, WorkoutSet } from '@/lib/types';
import { apiFetch, withBasePath } from '@/lib/api-client';
import { waitForModalHistoryToSettle } from '@/lib/use-modal-back-close';
import { t } from '@/lib/i18n';
import { vibrate } from '@/lib/alert-prefs';
import { ElapsedTime, useElapsed } from '@/components/ElapsedTime';
import {
  applyWorkingWeight,
  computeExerciseStatuses,
  progressionHintsForRoutine,
  summarizeCompletedSets,
  workingWeightReached,
} from '@/lib/workout-helpers';

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

const SET_TYPES: SetType[] = ['normal', 'warmup', 'dropset', 'failure'];

function isSetBeatingPr(weightStr: string, repsStr: string, pr?: ExercisePR): boolean {
  if (!pr || pr.max_weight <= 0) return false;
  const weight = Number(weightStr);
  if (Number.isNaN(weight) || weight <= 0) return false;
  const reps = Number(repsStr);
  const e1rm = !Number.isNaN(reps) && reps > 0 ? calcEpley1RM(weight, reps) : 0;
  return weight > pr.max_weight + 0.01 || (e1rm > 0 && e1rm > pr.max_e1rm + 0.1);
}

const HYDRATION_INTERVAL_SEC = 15 * 60;
const HYDRATION_KEY = 'platelog_hydration_reminder';
const toRoundedMinutes = (seconds: number) => Math.round(seconds / 60);
const toHydrationCycle = (seconds: number) => Math.floor(seconds / HYDRATION_INTERVAL_SEC);
const REST_OPTIONS = [0, 30, 45, 60, 75, 90, 120, 180];

export default function ActiveWorkoutPage() {
  const router = useRouter();
  const { confirm, toast } = useDialog();
  const { activeProfileId, activeProfile, activeDraft, saveDraft, loadingProfiles } = useProfile();

  const [draft, setDraft] = useState<ActiveWorkoutDraft | null>(null);
  const [restEndsAt, setRestEndsAt] = useState<number | null>(null);
  const [restTotalSec, setRestTotalSec] = useState<number>(60);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [replaceIdx, setReplaceIdx] = useState<number | null>(null);
  const [detailExId, setDetailExId] = useState<string | null>(null);
  const [menuOpenIdx, setMenuOpenIdx] = useState<number | null>(null);
  const [finishModalOpen, setFinishModalOpen] = useState(false);
  const [hydrationOn, setHydrationOn] = useState(false);
  const [dismissedCycle, setDismissedCycle] = useState(0);
  const [progressionHints, setProgressionHints] = useState<Record<string, AuditItem>>({});
  const [activeExKey, setActiveExKey] = useState<string | null>(null);
  const tapAnchorRef = useRef<{ el: HTMLElement; top: number } | null>(null);

  // Ticking a set can collapse a skipped exercise above, so keep the tapped button where it was on screen.
  // The page turns off native scroll anchoring (Safari has none) to avoid correcting twice.
  useLayoutEffect(() => {
    const anchor = tapAnchorRef.current;
    if (!anchor) return;
    tapAnchorRef.current = null;
    const delta = anchor.el.getBoundingClientRect().top - anchor.top;
    if (delta) window.scrollBy({ top: delta, behavior: 'instant' });
  });
  const [notesOpenKeys, setNotesOpenKeys] = useState<Set<string>>(new Set());
  const [doneOpenKeys, setDoneOpenKeys] = useState<Set<string>>(new Set());
  const [updateRoutineOnSave, setUpdateRoutineOnSave] = useState(true);
  const [saving, setSaving] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [plateCalcOpen, setPlateCalcOpen] = useState(false);
  const [plateCalcWeight, setPlateCalcWeight] = useState<number>(40);
  const [plateCalcBarId, setPlateCalcBarId] = useState<string>('barbell');
  const [prs, setPrs] = useState<Record<string, ExercisePR>>({});
  const [latestWeightKg, setLatestWeightKg] = useState<number | null>(null);
  const [caloriesBurnedInput, setCaloriesBurnedInput] = useState<string>('');
  const [caloriesManuallyEdited, setCaloriesManuallyEdited] = useState(false);
  const initializedRef = useRef(false);
  const draftIdRef = useRef<string | null>(null);
  const exerciseCardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    draftIdRef.current = draft?.id ?? null;
  }, [draft]);

  useEffect(() => {
    if (loadingProfiles) return;
    if (activeDraft) {
      if (!initializedRef.current || draftIdRef.current !== activeDraft.id) {
        setDraft(activeDraft);
        initializedRef.current = true;
      }
      return;
    }
    if (initializedRef.current) {
      // The saved draft was finished or cancelled: drop the stale local state
      // instead of resurrecting it (e.g. Back navigation to a cached page).
      setDraft(null);
      initializedRef.current = false;
      draftIdRef.current = null;
      return;
    }
    const fresh: ActiveWorkoutDraft = {
      id: safeUuid(),
      profile_id: activeProfileId,
      routine_id: null,
      title: t('Serbest Antrenman'),
      description: '',
      start_time: new Date().toISOString(),
      exercises: [],
    };
    setDraft(fresh);
    saveDraft(fresh);
    initializedRef.current = true;
  }, [loadingProfiles, activeDraft, activeProfileId, saveDraft]);

  useEffect(() => {
    if (draft && initializedRef.current) {
      saveDraft(draft);
    }
  }, [draft, saveDraft]);

  const draftExerciseIdsKey = draft
    ? Array.from(new Set(draft.exercises.map((e) => e.exercise_template_id))).join(',')
    : '';

  useEffect(() => {
    if (!draft?.profile_id || !draftExerciseIdsKey) return;
    const routineParam = draft.routine_id
      ? `&routineId=${encodeURIComponent(draft.routine_id)}`
      : '';
    apiFetch(
      `/api/previous-sets?profileId=${encodeURIComponent(draft.profile_id)}&exerciseIds=${encodeURIComponent(draftExerciseIdsKey)}${routineParam}`,
      { cache: 'no-store' }
    )
      .then((r) => r.json())
      .then((data) => {
        if (data?.prs) {
          setPrs((prev) => ({ ...prev, ...data.prs }));
        }
      })
      .catch(() => {});
  }, [draft?.profile_id, draft?.routine_id, draftExerciseIdsKey]);

  useEffect(() => {
    if (!draft?.profile_id) return;
    apiFetch(
      `/api/measurements?profileId=${encodeURIComponent(draft.profile_id)}&days=365`,
      { cache: 'no-store' }
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const w = data?.latest?.weight_kg;
        if (typeof w === 'number' && Number.isFinite(w)) {
          setLatestWeightKg(w);
        }
      })
      .catch(() => {});
  }, [draft?.profile_id]);

  useEffect(() => {
    if (!draft?.profile_id || !draft.routine_id) return;
    const routineId = draft.routine_id;
    apiFetch(`/api/audit?profileId=${encodeURIComponent(draft.profile_id)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setProgressionHints(progressionHintsForRoutine(data?.items ?? [], routineId)))
      .catch(() => {});
  }, [draft?.profile_id, draft?.routine_id]);

  const elapsedMin = useElapsed(draft?.start_time, toRoundedMinutes);

  const estimatedCalories = useMemo(() => {
    if (!draft) return 0;
    return estimateWorkoutCalories({
      durationMinutes: Math.max(1, elapsedMin),
      weightKg: latestWeightKg,
      exercises: draft.exercises.map((ex) => ({
        type: ex.type,
        primary_muscle_group: ex.primary_muscle_group,
        sets: ex.sets.map((s) => ({
          completed: s.completed,
          duration_seconds: s.duration_seconds ? Number(s.duration_seconds) : null,
        })),
      })),
    });
  }, [draft, elapsedMin, latestWeightKg]);

  useEffect(() => {
    let lock: { release?: () => Promise<void> } | null = null;
    let cancelled = false;

    const acquireWakeLock = () => {
      try {
        if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
        const wl = (
          navigator as unknown as {
            wakeLock?: { request?: (t: string) => Promise<{ release?: () => Promise<void> }> };
          }
        ).wakeLock;
        wl?.request?.('screen')
          .then((l) => {
            if (cancelled) {
              l?.release?.().catch(() => {});
              return;
            }
            lock = l;
          })
          .catch(() => {});
      } catch {
        // ignore on unsupported or non-HTTPS browsers
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        acquireWakeLock();
      }
    };

    acquireWakeLock();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      try {
        lock?.release?.().catch(() => {});
      } catch {
        // ignore
      }
    };
  }, []);

  const prSetKeys = useMemo(() => {
    const keys = new Set<string>();
    if (!draft) return keys;
    const seenExercises = new Set<string>();
    for (const exercise of draft.exercises) {
      const pr = prs[exercise.exercise_template_id];
      for (const set of exercise.sets) {
        if (!set.completed || seenExercises.has(exercise.exercise_template_id)) continue;
        if (isSetBeatingPr(set.weight_kg, set.reps, pr)) {
          keys.add(set.draft_key);
          seenExercises.add(exercise.exercise_template_id);
        }
      }
    }
    return keys;
  }, [draft, prs]);

  const stats = useMemo(() => {
    if (!draft) return { volume: 0, completedSets: 0, totalSets: 0, prCount: 0 };
    let volume = 0;
    let completedSets = 0;
    let totalSets = 0;

    for (const ex of draft.exercises) {
      for (const s of ex.sets) {
        totalSets++;
        if (s.completed) {
          completedSets++;
          const w = Number(s.weight_kg);
          const r = Number(s.reps);
          if (!Number.isNaN(w) && !Number.isNaN(r) && w > 0 && r > 0) {
            volume += w * r;
          }
        }
      }
    }
    return { volume, completedSets, totalSets, prCount: prSetKeys.size };
  }, [draft, prSetKeys]);

  const exerciseStatuses = useMemo(
    () => computeExerciseStatuses(draft?.exercises ?? [], activeExKey ?? undefined),
    [draft?.exercises, activeExKey]
  );

  function toggleKey(setKeys: typeof setNotesOpenKeys, key: string) {
    setKeys((prev) => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }

  function setCollapsed(key: string, collapsed: boolean) {
    setDraft((prev) =>
      prev
        ? { ...prev, exercises: prev.exercises.map((e) => (e.draft_key === key ? { ...e, collapsed } : e)) }
        : prev
    );
  }

  const hydrationCycle = useElapsed(draft?.start_time, toHydrationCycle);
  const showHydration = hydrationOn && hydrationCycle >= 1 && dismissedCycle !== hydrationCycle;

  useEffect(() => {
    setHydrationOn(window.localStorage.getItem(HYDRATION_KEY) === '1');
  }, []);

  useEffect(() => {
    if (showHydration) vibrate(80);
  }, [showHydration, hydrationCycle]);

  function toggleHydration() {
    window.localStorage.setItem(HYDRATION_KEY, hydrationOn ? '0' : '1');
    setHydrationOn(!hydrationOn);
  }

  function startRestTimer(seconds: number) {
    if (seconds <= 0) return;
    unlockTimerAudio();
    try {
      if (
        typeof Notification !== 'undefined' &&
        Notification.permission === 'default'
      ) {
        Promise.resolve(Notification.requestPermission()).catch(() => {});
      }
    } catch {
      // ignore on non-HTTPS browsers
    }
    setRestTotalSec(seconds);
    setRestEndsAt(Date.now() + seconds * 1000);
  }

  function adjustRestTimer(deltaSec: number) {
    setRestEndsAt((prev) => {
      if (!prev) return null;
      const next = prev + deltaSec * 1000;
      if (next <= Date.now()) return Date.now();
      return next;
    });
    if (deltaSec > 0) setRestTotalSec((total) => total + deltaSec);
  }

  async function handleAddOrReplaceExercises(picked: ExerciseTemplate[]) {
    if (!draft || picked.length === 0) return;
    const ids = picked.map((p) => p.id).join(',');
    let prevMap: Record<string, WorkoutSet[]> = {};
    try {
      const routineParam = draft.routine_id
        ? `&routineId=${encodeURIComponent(draft.routine_id)}`
        : '';
      const res = await apiFetch(
        `/api/previous-sets?profileId=${encodeURIComponent(draft.profile_id)}&exerciseIds=${encodeURIComponent(ids)}${routineParam}`
      );
      const data = await res.json();
      prevMap = data.previousSets || {};
    } catch {
      prevMap = {};
    }

    if (replaceIdx !== null) {
      const ex = picked[0];
      const prevSets = prevMap[ex.id] || [];
      setDraft((prev) => {
        if (!prev) return prev;
        const nextExs = [...prev.exercises];
        const old = nextExs[replaceIdx];
        nextExs[replaceIdx] = {
          ...old,
          exercise_template_id: ex.id,
          title: ex.title,
          type: ex.type,
          primary_muscle_group: ex.primary_muscle_group,
          equipment: ex.equipment,
          thumbnail_url: ex.thumbnail_url,
          previous_sets: prevSets,
        };
        return { ...prev, exercises: nextExs };
      });
      setReplaceIdx(null);
      return;
    }

    setDraft((prev) => {
      if (!prev) return prev;
      const appended = picked.map((ex) => {
        const prevSets = prevMap[ex.id] || [];
        const baseSets =
          prevSets.length > 0
            ? prevSets.map((ps) => ({
                draft_key: uid(),
                type: (ps.type || 'normal') as SetType,
                weight_kg: ps.weight_kg !== null ? String(ps.weight_kg) : '',
                reps: ps.reps !== null ? String(ps.reps) : '',
                rep_range_start: null,
                rep_range_end: null,
                duration_seconds: ps.duration_seconds !== null ? String(ps.duration_seconds) : '',
                distance_meters: ps.distance_meters !== null ? String(ps.distance_meters) : '',
                rpe: '',
                completed: false,
              }))
            : [
                {
                  draft_key: uid(),
                  type: 'normal' as SetType,
                  weight_kg: '',
                  reps: '',
                  rep_range_start: null,
                  rep_range_end: null,
                  duration_seconds: '',
                  distance_meters: '',
                  rpe: '',
                  completed: false,
                },
              ];

        return {
          draft_key: uid(),
          exercise_template_id: ex.id,
          title: ex.title,
          type: ex.type,
          primary_muscle_group: ex.primary_muscle_group,
          equipment: ex.equipment,
          thumbnail_url: ex.thumbnail_url,
          notes: '',
          rest_seconds: 60,
          superset_id: null,
          previous_sets: prevSets,
          sets: baseSets,
        };
      });

      return { ...prev, exercises: [...prev.exercises, ...appended] };
    });
  }

  function updateSet(
    exIdx: number,
    setIdx: number,
    patch: Partial<ActiveWorkoutDraft['exercises'][number]['sets'][number]>
  ) {
    const key = draft?.exercises[exIdx]?.draft_key;
    if (key) setActiveExKey(key);
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        exercises: prev.exercises.map((ex, i) =>
          i === exIdx
            ? {
                ...ex,
                sets: ex.sets.map((s, si) => (si === setIdx ? { ...s, ...patch } : s)),
              }
            : ex
        ),
      };
    });
  }

  function toggleSetComplete(exIdx: number, setIdx: number, button: HTMLElement) {
    if (!draft) return;
    tapAnchorRef.current = { el: button, top: button.getBoundingClientRect().top };
    const ex = draft.exercises[exIdx];
    const s = ex.sets[setIdx];
    const nextCompleted = !s.completed;

    const prevSet = alignPreviousSets(ex.sets, ex.previous_sets)[setIdx];
    const patch: Partial<typeof s> = { completed: nextCompleted };
    if (nextCompleted) {
      if (s.weight_kg === '' && prevSet?.weight_kg !== null && prevSet?.weight_kg !== undefined) {
        patch.weight_kg = String(prevSet.weight_kg);
      }
      if (s.reps === '') {
        if (s.rep_range_start !== null) {
          patch.reps = String(s.rep_range_start);
        } else if (s.rep_range_end !== null) {
          patch.reps = String(s.rep_range_end);
        } else if (prevSet?.reps !== null && prevSet?.reps !== undefined) {
          patch.reps = String(prevSet.reps);
        }
      }
      if (
        s.duration_seconds === '' &&
        prevSet?.duration_seconds !== null &&
        prevSet?.duration_seconds !== undefined
      ) {
        patch.duration_seconds = String(prevSet.duration_seconds);
      }
    }

    updateSet(exIdx, setIdx, patch);

    if (nextCompleted) {
      unlockTimerAudio();
      const pr = prs[ex.exercise_template_id];
      const nextWeight = patch.weight_kg ?? s.weight_kg;
      const nextReps = patch.reps ?? s.reps;
      const alreadyHasPrToday = draft.exercises.some(
        (item) =>
          item.exercise_template_id === ex.exercise_template_id &&
          item.sets.some((set) => set.draft_key !== s.draft_key && prSetKeys.has(set.draft_key))
      );
      if (!alreadyHasPrToday && isSetBeatingPr(nextWeight, nextReps, pr)) {
        playPrChime();
      }
      vibrate(40);
      if (ex.rest_seconds > 0) {
        startRestTimer(ex.rest_seconds);
      }

      // Smart Superset or Next-Exercise Auto-Scroll
      let nextScrollKey: string | null = null;
      if (ex.superset_id !== null) {
        const supersetMembers = draft.exercises
          .map((item, idx) => ({ item, idx }))
          .filter(({ item }) => item.superset_id === ex.superset_id);

        const posInGroup = supersetMembers.findIndex((m) => m.idx === exIdx);
        const isLastInGroup = posInGroup === supersetMembers.length - 1;
        const lastGroupIdx = supersetMembers[supersetMembers.length - 1]?.idx ?? exIdx;
        const isLastSetOfCurrent =
          setIdx === ex.sets.length - 1 ||
          ex.sets.every((st, sIdx) => (sIdx === setIdx ? true : st.completed));
        const nextOutsideSuperset = draft.exercises.find(
          (item, idx) => idx > lastGroupIdx && item.superset_id !== ex.superset_id
        );

        if (isLastInGroup) {
          if (isLastSetOfCurrent) {
            nextScrollKey = nextOutsideSuperset ? nextOutsideSuperset.draft_key : null;
          } else {
            const earlierPartner = supersetMembers.find(
              ({ item, idx }) => idx !== exIdx && item.sets.some((st) => !st.completed)
            );
            if (earlierPartner) nextScrollKey = earlierPartner.item.draft_key;
          }
        } else {
          const afterPartner = supersetMembers.find(
            ({ item, idx }) => idx > exIdx && item.sets.some((st) => !st.completed)
          );
          if (afterPartner) {
            nextScrollKey = afterPartner.item.draft_key;
          } else if (!isLastSetOfCurrent) {
            const anyPartner = supersetMembers.find(
              ({ item, idx }) => idx !== exIdx && item.sets.some((st) => !st.completed)
            );
            if (anyPartner) nextScrollKey = anyPartner.item.draft_key;
          } else {
            const allSupersetDone = supersetMembers.every(({ item, idx }) =>
              item.sets.every((st, sIdx) => (idx === exIdx && sIdx === setIdx ? true : st.completed))
            );
            if (allSupersetDone) {
              nextScrollKey = nextOutsideSuperset ? nextOutsideSuperset.draft_key : null;
            } else {
              const anyPartner = supersetMembers.find(
                ({ item, idx }) => idx !== exIdx && item.sets.some((st) => !st.completed)
              );
              if (anyPartner) nextScrollKey = anyPartner.item.draft_key;
            }
          }
        }
      } else {
        const allDoneInExercise = ex.sets.every((item, idx) =>
          idx === setIdx ? true : item.completed
        );
        if (
          (setIdx === ex.sets.length - 1 || allDoneInExercise) &&
          exIdx + 1 < draft.exercises.length
        ) {
          nextScrollKey = draft.exercises[exIdx + 1].draft_key;
        }
      }

      if (nextScrollKey) {
        setActiveExKey(nextScrollKey);
        const keyToScroll = nextScrollKey;
        window.setTimeout(() => {
          exerciseCardRefs.current[keyToScroll]?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }, 180);
      }
    }
  }

  function copyPreviousToSet(exIdx: number, setIdx: number) {
    if (!draft) return;
    const targetExercise = draft.exercises[exIdx];
    const prevSet = targetExercise
      ? alignPreviousSets(targetExercise.sets, targetExercise.previous_sets)[setIdx]
      : undefined;
    if (!prevSet) return;
    updateSet(exIdx, setIdx, {
      weight_kg: prevSet.weight_kg !== null ? String(prevSet.weight_kg) : '',
      reps: prevSet.reps !== null ? String(prevSet.reps) : '',
      duration_seconds: prevSet.duration_seconds !== null ? String(prevSet.duration_seconds) : '',
      distance_meters: prevSet.distance_meters !== null ? String(prevSet.distance_meters) : '',
    });
  }

  function addSet(exIdx: number) {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        exercises: prev.exercises.map((ex, i) => {
          if (i !== exIdx) return ex;
          const last = ex.sets[ex.sets.length - 1];
          const lastHasRange =
            last && (last.rep_range_start !== null || last.rep_range_end !== null);
          return {
            ...ex,
            sets: [
              ...ex.sets,
              {
                draft_key: uid(),
                type: 'normal',
                weight_kg: last ? last.weight_kg : '',
                reps: last && !lastHasRange ? last.reps : '',
                rep_range_start: last ? last.rep_range_start : null,
                rep_range_end: last ? last.rep_range_end : null,
                duration_seconds: last ? last.duration_seconds : '',
                distance_meters: last ? last.distance_meters : '',
                rpe: '',
                completed: false,
              },
            ],
          };
        }),
      };
    });
  }

  function removeSet(exIdx: number, setIdx: number) {
    const exKey = draft?.exercises[exIdx]?.draft_key;
    const removed = draft?.exercises[exIdx]?.sets[setIdx];
    if (!removed) return;
    const patchSets = (change: (sets: NonNullable<typeof removed>[]) => NonNullable<typeof removed>[]) =>
      setDraft((prev) =>
        prev
          ? {
              ...prev,
              exercises: prev.exercises.map((ex) =>
                ex.draft_key === exKey ? { ...ex, sets: change(ex.sets) } : ex
              ),
            }
          : prev
      );
    patchSets((sets) => sets.filter((s) => s.draft_key !== removed.draft_key));
    toast(t('Set silindi.'), 'info', {
      actionLabel: t('Geri Al'),
      onAction: () => patchSets((sets) => [...sets.slice(0, setIdx), removed, ...sets.slice(setIdx)]),
    });
  }

  function cycleSetType(exIdx: number, setIdx: number) {
    if (!draft) return;
    const cur = draft.exercises[exIdx].sets[setIdx].type;
    const next = SET_TYPES[(SET_TYPES.indexOf(cur) + 1) % SET_TYPES.length];
    updateSet(exIdx, setIdx, { type: next });
  }

  function moveExercise(idx: number, dir: -1 | 1) {
    setMenuOpenIdx(null);
    setDraft((prev) => {
      if (!prev) return prev;
      const list = [...prev.exercises];
      const target = idx + dir;
      if (target < 0 || target >= list.length) return prev;
      [list[idx], list[target]] = [list[target], list[idx]];
      return { ...prev, exercises: list };
    });
  }

  function removeExercise(idx: number) {
    setMenuOpenIdx(null);
    const removed = draft?.exercises[idx];
    if (!removed) return;
    setDraft((prev) =>
      prev ? { ...prev, exercises: prev.exercises.filter((e) => e.draft_key !== removed.draft_key) } : prev
    );
    toast(t('Hareket kaldırıldı.'), 'info', {
      actionLabel: t('Geri Al'),
      onAction: () =>
        setDraft((prev) =>
          prev
            ? { ...prev, exercises: [...prev.exercises.slice(0, idx), removed, ...prev.exercises.slice(idx)] }
            : prev
        ),
    });
  }

  function toggleSuperset(exIdx: number) {
    setMenuOpenIdx(null);
    setDraft((prev) => {
      if (!prev || prev.exercises.length < 2) return prev;
      const list = prev.exercises;
      const cur = list[exIdx];
      if (cur.superset_id !== null) {
        const oldId = cur.superset_id;
        const next = list.map((e, i) => (i === exIdx ? { ...e, superset_id: null } : e));
        const remaining = next.filter((e) => e.superset_id === oldId);
        return {
          ...prev,
          exercises:
            remaining.length === 1
              ? next.map((e) => (e.superset_id === oldId ? { ...e, superset_id: null } : e))
              : next,
        };
      }
      const partnerIdx = exIdx + 1 < list.length ? exIdx + 1 : exIdx - 1;
      const partner = list[partnerIdx];
      const maxId = list.reduce((m, e) => Math.max(m, e.superset_id ?? 0), 0);
      const targetId = partner.superset_id ?? maxId + 1;
      return {
        ...prev,
        exercises: list.map((e, i) =>
          i === exIdx || i === partnerIdx ? { ...e, superset_id: targetId } : e
        ),
      };
    });
  }

  /**
   * Leaves the page after the draft was cleared. Soft navigation can stall (e.g. in a WebView),
   * so fall back to a full page load if it has not moved on shortly.
   */
  async function leaveWorkoutPage(target: string) {
    setLeaving(true);
    // Let the closing dialog drop its history entry first so it cannot undo the replace.
    await waitForModalHistoryToSettle();
    router.replace(target);
    window.setTimeout(() => {
      if (window.location.pathname.includes('/workout')) window.location.assign(withBasePath(target));
    }, 2000);
  }

  async function cancelWorkout() {
    const ok = await confirm({
      title: t('Antrenmanı İptal Et'),
      message: t('Antrenmanı iptal edip çıkmak istediğine emin misin? Kaydedilmemiş veriler silinecek.'),
      confirmLabel: t('İptal Et ve Çık'),
      tone: 'danger',
    });
    if (!ok) return;
    saveDraft(null);
    setDraft(null);
    await leaveWorkoutPage('/');
  }

  async function finishWorkout() {
    if (!draft) return;
    if (draft.exercises.length > 0 && stats.completedSets === 0) {
      const ok = await confirm({
        title: t('Tamamlanan Set Yok'),
        message: t('Henüz hiçbir seti tamamlandı olarak işaretlemedin. Yine de tüm setleri kaydedip bitirmek istiyor musun?'),
        confirmLabel: t('Yine de Kaydet'),
        tone: 'primary',
      });
      if (!ok) return;
    }
    setSaving(true);
    try {
      const toNumOrNull = (val: string): number | null => {
        if (val === '') return null;
        const n = Number(val);
        return Number.isFinite(n) ? n : null;
      };

      const hasAnyCompleted = stats.completedSets > 0;
      const shouldUpdateRoutine = Boolean(draft.routine_id && updateRoutineOnSave);
      const trimmedCalories = caloriesBurnedInput.trim();
      const parsedCalories =
        trimmedCalories === ''
          ? null
          : Math.min(10000, Math.max(0, Math.round(Number(trimmedCalories))));

      const payload = {
        profile_id: draft.profile_id,
        routine_id: draft.routine_id,
        title: draft.title.trim() || t('Antrenman'),
        description: draft.description.trim() || null,
        calories_burned:
          parsedCalories !== null && Number.isFinite(parsedCalories) ? parsedCalories : null,
        start_time: draft.start_time,
        end_time: new Date().toISOString(),
        updateRoutine: shouldUpdateRoutine,
        exercises: draft.exercises
          .map((ex) => {
            const completedSets = ex.sets.filter((s) => s.completed);
            const setsToSave = hasAnyCompleted ? completedSets : ex.sets;
            return {
              exercise_template_id: ex.exercise_template_id,
              title: ex.title,
              notes: ex.notes.trim() || null,
              superset_id: ex.superset_id,
              sets: setsToSave.map((s) => ({
                type: s.type,
                weight_kg: toNumOrNull(s.weight_kg),
                reps: toNumOrNull(s.reps),
                duration_seconds: toNumOrNull(s.duration_seconds),
                distance_meters: toNumOrNull(s.distance_meters),
                rpe: toNumOrNull(s.rpe),
                completed: hasAnyCompleted ? s.completed : true,
              })),
            };
          })
          .filter((ex) => ex.sets.length > 0),
        routineExercises: shouldUpdateRoutine
          ? draft.exercises.map((ex) => ({
              exercise_template_id: ex.exercise_template_id,
              notes: ex.notes.trim() || null,
              rest_seconds: ex.rest_seconds,
              superset_id: ex.superset_id,
              sets: ex.sets.map((s) => {
                const hasRange = s.rep_range_start !== null || s.rep_range_end !== null;
                return {
                  type: s.type,
                  weight_kg: toNumOrNull(s.weight_kg),
                  reps: hasRange ? null : toNumOrNull(s.reps),
                  rep_range_start: hasRange ? s.rep_range_start : null,
                  rep_range_end: hasRange ? s.rep_range_end : null,
                  duration_seconds: toNumOrNull(s.duration_seconds),
                  distance_meters: toNumOrNull(s.distance_meters),
                };
              }),
            }))
          : undefined,
      };

      const res = await apiFetch('/api/workouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json();
        toast(err.error || t('Antrenman kaydedilemedi.'), 'error');
        return;
      }

      const data = await res.json();
      saveDraft(null);
      setDraft(null);
      setFinishModalOpen(false);
      toast(t('Antrenman kaydedildi!'), 'success');
      await leaveWorkoutPage(`/history/detail?id=${encodeURIComponent(data.workout.id)}`);
    } finally {
      setSaving(false);
    }
  }

  if (!draft) {
    return (
      <div className="p-8 text-center text-sm text-muted">
        {leaving ? t('Çıkılıyor...') : t('Antrenman hazırlanıyor...')}
      </div>
    );
  }

  return (
    <div className="pb-32 [overflow-anchor:none]">
      <header className="sticky top-0 z-30 border-b border-line bg-nav px-4 py-3 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={cancelWorkout}
            className="rounded-xl bg-subtle px-3 py-2 text-xs font-semibold text-red-500"
          >
            {t('İptal')}
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setPlateCalcWeight(40);
                setPlateCalcBarId('barbell');
                setPlateCalcOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-subtle px-2.5 py-2 text-xs font-semibold text-fg-secondary hover:text-fg"
              title={t('Plaka & İstasyon Yardımcısı')}
            >
              <Disc className="h-4 w-4 text-accent-text" />
              {t('button::Plaka')}
            </button>
            <button
              type="button"
              onClick={() => {
                playTimerChime();
                startRestTimer(60);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent-soft px-3 py-2 text-xs font-semibold text-accent-text"
            >
              <Timer className="h-4 w-4" />
              {t('Sayaç')}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!caloriesManuallyEdited) {
                setCaloriesBurnedInput(String(estimatedCalories));
              }
              setFinishModalOpen(true);
            }}
            className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-white active:scale-95"
          >
            {t('Bitir')}
          </button>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-2.5 text-center">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted">{t('Süre')}</div>
            <div className="font-mono text-sm font-bold text-accent-text">
              <ElapsedTime startTime={draft.start_time} />
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted">{t('Hacim')}</div>
            <div className="text-sm font-bold text-fg">{formatKg(stats.volume)} kg</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted">{t('Setler')}</div>
            <div className="text-sm font-bold text-emerald-500">
              {stats.completedSets}/{stats.totalSets}
            </div>
          </div>
        </div>
      </header>

      <div className="px-4 pt-4 space-y-2">
        <input
          type="text"
          autoComplete="off"
          value={draft.title}
          onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          className="w-full bg-transparent text-lg font-extrabold text-fg outline-none"
        />
        <button
          type="button"
          onClick={toggleHydration}
          aria-pressed={hydrationOn}
          className="inline-flex items-center gap-1.5 rounded-lg bg-subtle px-2.5 py-1 text-[11px] font-semibold text-muted"
        >
          <Droplets className={`h-3.5 w-3.5 ${hydrationOn ? 'text-accent-text' : ''}`} />
          {hydrationOn ? t('Su hatırlatması: Açık') : t('Su hatırlatması: Kapalı')}
        </button>
      </div>

      <div className="space-y-4 p-4">
        {draft.exercises.length === 0 ? (
          <div className="rounded-2xl border border-line bg-card p-8 text-center space-y-2">
            <Dumbbell className="mx-auto h-8 w-8 text-muted" />
            <div className="text-sm font-semibold text-fg-secondary">{t('Henüz hareket eklenmedi')}</div>
            <p className="text-xs text-muted">
              {t('Aşağıdaki "Hareket Ekle" butonundan egzersiz seçebilirsin.')}
            </p>
          </div>
        ) : (
          draft.exercises.map((ex, exIdx) => {
            const mode = getSetMetricsMode(ex.type);
            const img = ex.thumbnail_url;
            const ss = getSupersetStyle(ex.superset_id);
            const rowGridClass =
              mode === 'weight_reps'
                ? 'grid-cols-[36px_minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,0.9fr)_72px]'
                : mode === 'distance_duration'
                  ? 'grid-cols-[36px_minmax(0,1fr)_minmax(0,0.95fr)_minmax(0,1.1fr)_72px]'
                  : 'grid-cols-[36px_minmax(0,1fr)_minmax(0,2fr)_72px]';
            const status = exerciseStatuses[exIdx];
            const progression = draft.routine_id ? progressionHints[ex.exercise_template_id] : undefined;
            const suggestedKg = progression?.recommended_weight_kg;
            const doneCount = ex.sets.filter((st) => st.completed).length;
            const notesOpen = notesOpenKeys.has(ex.draft_key);
            const doneOpen = doneOpenKeys.has(ex.draft_key);
            const setCardRef = (el: HTMLDivElement | null) => {
              exerciseCardRefs.current[ex.draft_key] = el;
            };

            if (status === 'done' && !doneOpen) {
              return (
                <div key={ex.draft_key} ref={setCardRef} className="scroll-mt-32">
                  <button
                    type="button"
                    onClick={() => toggleKey(setDoneOpenKeys, ex.draft_key)}
                    className="flex w-full items-center gap-2.5 rounded-2xl border border-emerald-500/30 bg-done px-3.5 py-2.5 text-left"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                      <Check className="h-4 w-4" strokeWidth={3} />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold text-fg">{ex.title}</span>
                    <span className="shrink-0 text-xs font-semibold text-emerald-500">
                      {summarizeCompletedSets(ex.sets, ex.type)}
                    </span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted" />
                  </button>
                </div>
              );
            }

            if (status !== 'done' && (ex.collapsed ?? status === 'skipped')) {
              return (
                <div key={ex.draft_key} ref={setCardRef} className="scroll-mt-32">
                  <button
                    type="button"
                    onClick={() => setCollapsed(ex.draft_key, false)}
                    className="flex w-full items-center gap-2.5 rounded-2xl border border-dashed border-strong bg-card px-3.5 py-2.5 text-left"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-subtle text-muted">
                      <SkipForward className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold text-muted">{ex.title}</span>
                    <span className="shrink-0 text-xs font-semibold text-muted">
                      {doneCount === 0 ? t('Atlandı') : t('{done}/{total} set', { done: doneCount, total: ex.sets.length })}
                    </span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted" />
                  </button>
                </div>
              );
            }

            return (
              <div
                key={ex.draft_key}
                ref={setCardRef}
                style={ss ? { borderLeftColor: ss.border, borderLeftWidth: '4px' } : undefined}
                className={`relative scroll-mt-32 rounded-2xl border bg-card p-3.5 space-y-3 shadow-xs ${
                  status === 'current' ? 'border-accent ring-2 ring-accent/25' : 'border-line'
                }`}
              >
                {status === 'done' && (
                  <button
                    type="button"
                    onClick={() => toggleKey(setDoneOpenKeys, ex.draft_key)}
                    className="flex w-full items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-semibold text-emerald-500"
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={3} /> {t('Tamamlandı · Küçült')}
                    <ChevronUp className="h-3.5 w-3.5" />
                  </button>
                )}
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
                    <span className="min-w-0">
                      {status === 'current' && (
                        <span className="mb-0.5 block text-[10px] font-bold uppercase tracking-wider text-accent-text">
                          {t('Şimdi')} · {t('{done}/{total} set', { done: doneCount, total: ex.sets.length })}
                        </span>
                      )}
                      <span className="block truncate text-sm font-bold text-accent-text">{ex.title}</span>
                    </span>
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    {mode === 'weight_reps' && (
                      <button
                        type="button"
                        onClick={() => {
                          const firstW = ex.sets
                            .map((st) => Number(st.weight_kg))
                            .find((w) => !Number.isNaN(w) && w > 0);
                          setPlateCalcWeight(firstW ?? 40);
                          setPlateCalcBarId(
                            inferBarId(
                              {
                                title: ex.title,
                                notes: ex.notes,
                                equipment: ex.equipment,
                                weightKg: firstW,
                              },
                              activeProfile?.bar_inventory
                            )
                          );
                          setPlateCalcOpen(true);
                        }}
                        className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-accent-text"
                        title={t('Bu hareket için plaka hesapla')}
                      >
                        <Disc className="h-4 w-4" />
                      </button>
                    )}
                    {status !== 'done' && (
                      <button
                        type="button"
                        onClick={() => setCollapsed(ex.draft_key, true)}
                        className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-fg"
                        title={t('Küçült')}
                        aria-label={t('Hareketi küçült')}
                      >
                        <ChevronUp className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setMenuOpenIdx(menuOpenIdx === exIdx ? null : exIdx)}
                      className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-fg"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {menuOpenIdx === exIdx && (
                  <div className="flex flex-wrap gap-1.5 rounded-xl border border-line bg-subtle p-2 text-xs">
                    <button
                      type="button"
                      onClick={() => moveExercise(exIdx, -1)}
                      className="inline-flex items-center gap-1 rounded-lg bg-card px-2.5 py-1.5 text-fg"
                    >
                      <ArrowUp className="h-3.5 w-3.5" /> {t('Yukarı')}
                    </button>
                    <button
                      type="button"
                      onClick={() => moveExercise(exIdx, 1)}
                      className="inline-flex items-center gap-1 rounded-lg bg-card px-2.5 py-1.5 text-fg"
                    >
                      <ArrowDown className="h-3.5 w-3.5" /> {t('Aşağı')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpenIdx(null);
                        setReplaceIdx(exIdx);
                        setPickerOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-card px-2.5 py-1.5 text-accent-text"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> {t('Değiştir')}
                    </button>
                    {draft.exercises.length >= 2 && (
                      <button
                        type="button"
                        onClick={() => toggleSuperset(exIdx)}
                        className="inline-flex items-center gap-1 rounded-lg bg-card px-2.5 py-1.5 text-purple-500"
                      >
                        <Link2 className="h-3.5 w-3.5" /> {ss ? t('Süperseti Ayır') : t('Süperset Yap')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeExercise(exIdx)}
                      className="inline-flex items-center gap-1 rounded-lg bg-red-500/15 px-2.5 py-1.5 text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> {t('Sil')}
                    </button>
                  </div>
                )}

                {status !== 'done' && suggestedKg && !workingWeightReached(ex.sets, suggestedKg) && (
                  <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2">
                    <TrendingUp className="h-4 w-4 shrink-0 text-emerald-500" />
                    <div className="min-w-0 flex-1 text-xs leading-snug">
                      <div className="font-semibold text-fg">
                        {t('Bugün {kg} kg dene', { kg: suggestedKg })}
                        <span className="font-normal text-muted"> {t('(geçen sefer {kg} kg)', { kg: progression.workout_max_weight })}</span>
                      </div>
                      <div className="text-[11px] text-muted">
                        {t('Tüm setlerde tekrar tavanına ulaştın')}
                        {progression.recommended_plate_hint ? ` · ${progression.recommended_plate_hint}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) =>
                          prev
                            ? {
                                ...prev,
                                exercises: prev.exercises.map((e) =>
                                  e.draft_key === ex.draft_key ? { ...e, sets: applyWorkingWeight(e.sets, suggestedKg) } : e
                                ),
                              }
                            : prev
                        )
                      }
                      className="shrink-0 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white active:scale-95"
                    >
                      {t('Uygula')}
                    </button>
                  </div>
                )}

                {notesOpen ? (
                  <div className="space-y-1">
                    <AutoResizeTextarea
                      value={ex.notes}
                      onChange={(e) =>
                        setDraft((prev) =>
                          prev
                            ? {
                                ...prev,
                                exercises: prev.exercises.map((item, i) =>
                                  i === exIdx ? { ...item, notes: e.target.value } : item
                                ),
                              }
                            : prev
                        )
                      }
                      placeholder={t('Hareket notu...')}
                      className="w-full rounded-xl border border-line bg-input px-3 py-2 text-xs leading-relaxed text-fg-secondary outline-none focus:border-accent"
                    />
                    <button
                      type="button"
                      onClick={() => toggleKey(setNotesOpenKeys, ex.draft_key)}
                      className="inline-flex items-center gap-1 px-1 text-[11px] font-semibold text-muted hover:text-fg"
                    >
                      <ChevronUp className="h-3.5 w-3.5" /> {t('Notu gizle')}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleKey(setNotesOpenKeys, ex.draft_key)}
                    className="flex w-full items-center gap-1.5 rounded-xl bg-subtle px-3 py-2 text-left text-xs text-fg-secondary"
                  >
                    <span className={`min-w-0 flex-1 truncate ${ex.notes.trim() ? '' : 'text-muted'}`}>
                      {ex.notes.trim() ? ex.notes.trim().split('\n')[0] : t('Not ekle...')}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted" />
                  </button>
                )}

                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 text-accent-text">
                    <Timer className="h-3.5 w-3.5" />
                    {t('Dinlenme:')}
                  </span>
                  <select
                    value={ex.rest_seconds}
                    onChange={(e) =>
                      setDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              exercises: prev.exercises.map((item, i) =>
                                i === exIdx
                                  ? { ...item, rest_seconds: Number(e.target.value) }
                                  : item
                              ),
                            }
                          : prev
                      )
                    }
                    className="rounded-lg border border-line bg-input px-2 py-1 text-xs font-medium text-accent-text"
                  >
                    {REST_OPTIONS.map((sec) => (
                      <option key={sec} value={sec}>
                        {sec === 0 ? t('Kapalı') : t('{n} sn', { n: sec })}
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

                <div className={`grid ${rowGridClass} items-center gap-1.5 px-1 text-[10px] font-bold uppercase text-muted`}>
                  <div className="text-center">Set</div>
                  <div className="text-center">{t('Önceki')}</div>
                  {mode === 'weight_reps' && (
                    <>
                      <div className="text-center">KG</div>
                      <div className="text-center">{t('Tekrar')}</div>
                    </>
                  )}
                  {mode === 'reps_only' && <div className="text-center">{t('Tekrar')}</div>}
                  {mode === 'duration' && <div className="text-center">{t('Süre (sn)')}</div>}
                  {mode === 'distance_duration' && (
                    <>
                      <div className="text-center">m</div>
                      <div className="text-center">{t('sn')}</div>
                    </>
                  )}
                  <div className="flex items-center justify-end gap-1">
                    <span className="w-9 text-center">✓</span>
                    <span className="w-7" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  {(() => {
                    const workingNums = getWorkingSetNumbers(ex.sets);
                    const alignedPrevSets = alignPreviousSets(ex.sets, ex.previous_sets);
                    return ex.sets.map((s, setIdx) => {
                    const prevSet = alignedPrevSets[setIdx];
                    const prevLabel = prevSet
                      ? mode === 'duration'
                        ? t('{n}sn', { n: prevSet.duration_seconds ?? '-' })
                        : mode === 'reps_only'
                          ? `${prevSet.reps ?? '-'}`
                          : `${prevSet.weight_kg ?? '-'}×${prevSet.reps ?? '-'}`
                      : '-';
                    const toNum = (value: string) => (value === '' ? null : Number(value));
                    const prevDelta =
                      s.type === 'warmup'
                        ? null
                        : getPreviousSetDelta({
                            mode,
                            currentWeightKg: toNum(s.weight_kg),
                            currentReps: toNum(s.reps),
                            currentDurationSeconds: toNum(s.duration_seconds),
                            currentDistanceMeters: toNum(s.distance_meters),
                            previous: prevSet,
                          });

                    const badge =
                      s.type === 'warmup'
                        ? 'W'
                        : s.type === 'dropset'
                          ? 'D'
                          : s.type === 'failure'
                            ? 'F'
                            : String(workingNums[setIdx]);

                    const repHint =
                      s.rep_range_start !== null && s.rep_range_end !== null
                        ? `${s.rep_range_start}-${s.rep_range_end}`
                        : '-';

                    const isPr = prSetKeys.has(s.draft_key);

                    return (
                      <div
                        key={s.draft_key}
                        className={`grid ${rowGridClass} items-center gap-1.5 rounded-xl p-1 transition-colors ${
                          s.completed ? 'bg-done' : ''
                        }`}
                      >
                        <div className="flex items-center">
                          <button
                            type="button"
                            onClick={() => cycleSetType(exIdx, setIdx)}
                            className={`h-9 w-full rounded-lg text-xs font-bold ${
                              s.type === 'warmup'
                                ? 'bg-amber-500/20 text-amber-500'
                                : s.type === 'dropset'
                                  ? 'bg-purple-500/20 text-purple-500'
                                  : s.type === 'failure'
                                    ? 'bg-red-500/20 text-red-500'
                                    : 'bg-subtle text-fg'
                            }`}
                          >
                            {badge}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => copyPreviousToSet(exIdx, setIdx)}
                          className="truncate text-center text-xs font-medium text-muted hover:text-accent-text"
                          title={t('Önceki değeri kopyala')}
                        >
                          {prevLabel}
                          {prevDelta && (
                            <span
                              className={`ml-0.5 font-bold ${prevDelta === 'up' ? 'text-emerald-500' : 'text-red-500'}`}
                            >
                              {prevDelta === 'up' ? '↑' : '↓'}
                            </span>
                          )}
                        </button>

                        {mode === 'weight_reps' && (
                          <>
                            <input
                              type="number"
                              autoComplete="off"
                              step="0.25"
                              inputMode="decimal"
                              value={s.weight_kg}
                              onChange={(e) =>
                                updateSet(exIdx, setIdx, { weight_kg: e.target.value })
                              }
                              placeholder="-"
                              className="w-full min-w-0 rounded-lg border border-line bg-input py-2 text-center text-sm font-semibold text-fg outline-none focus:border-accent"
                            />
                            <input
                              type="number"
                              autoComplete="off"
                              inputMode="numeric"
                              value={s.reps}
                              onChange={(e) => updateSet(exIdx, setIdx, { reps: e.target.value })}
                              placeholder={repHint}
                              className="w-full min-w-0 rounded-lg border border-line bg-input py-2 text-center text-sm font-semibold text-fg outline-none focus:border-accent"
                            />
                          </>
                        )}

                        {mode === 'reps_only' && (
                          <input
                            type="number"
                            autoComplete="off"
                            inputMode="numeric"
                            value={s.reps}
                            onChange={(e) => updateSet(exIdx, setIdx, { reps: e.target.value })}
                            placeholder={repHint}
                            className="w-full min-w-0 rounded-lg border border-line bg-input py-2 text-center text-sm font-semibold text-fg outline-none focus:border-accent"
                          />
                        )}

                        {mode === 'duration' && (
                          <input
                            type="number"
                            autoComplete="off"
                            inputMode="numeric"
                            value={s.duration_seconds}
                            onChange={(e) =>
                              updateSet(exIdx, setIdx, { duration_seconds: e.target.value })
                            }
                            placeholder={t('sn')}
                            className="w-full min-w-0 rounded-lg border border-line bg-input py-2 text-center text-sm font-semibold text-fg outline-none focus:border-accent"
                          />
                        )}

                        {mode === 'distance_duration' && (
                          <>
                            <input
                              type="number"
                              autoComplete="off"
                              inputMode="decimal"
                              value={s.distance_meters}
                              onChange={(e) =>
                                updateSet(exIdx, setIdx, { distance_meters: e.target.value })
                              }
                              placeholder="m"
                              className="w-full min-w-0 rounded-lg border border-line bg-input py-2 text-center text-sm font-semibold text-fg outline-none focus:border-accent"
                            />
                            <input
                              type="number"
                              autoComplete="off"
                              inputMode="numeric"
                              value={s.duration_seconds}
                              onChange={(e) =>
                                updateSet(exIdx, setIdx, { duration_seconds: e.target.value })
                              }
                              placeholder={t('sn')}
                              className="w-full min-w-0 rounded-lg border border-line bg-input py-2 text-center text-sm font-semibold text-fg outline-none focus:border-accent"
                            />
                          </>
                        )}

                        <div className="flex items-center justify-end gap-1">
                          <div className="relative shrink-0">
                            <button
                              type="button"
                              onClick={(e) => toggleSetComplete(exIdx, setIdx, e.currentTarget)}
                              aria-label={t('Seti tamamla')}
                              aria-pressed={s.completed}
                              title={isPr ? t('Tamamlandı · Yeni Kişisel Rekor (PR)!') : undefined}
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors active:scale-95 ${
                                s.completed
                                  ? 'bg-emerald-500 text-white'
                                  : 'bg-subtle text-muted'
                              }`}
                            >
                              <Check className="h-4 w-4" strokeWidth={2.8} />
                            </button>
                            {isPr && (
                              <span
                                className="pointer-events-none absolute -top-1.5 -left-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-white shadow-xs ring-2 ring-card"
                                title={t('Yeni Kişisel Rekor (PR)!')}
                              >
                                <Trophy className="h-2.5 w-2.5" />
                              </span>
                            )}
                          </div>
                          {ex.sets.length > 1 ? (
                            <button
                              type="button"
                              onClick={() => removeSet(exIdx, setIdx)}
                              className="flex h-9 w-7 shrink-0 items-center justify-center rounded-lg text-muted hover:text-red-500 active:bg-subtle"
                              title={t('Seti Sil')}
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <span className="w-7 shrink-0" />
                          )}
                        </div>
                      </div>
                    );
                    });
                  })()}
                </div>

                {ex.sets.some((st) => st.type === 'failure') && (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-500">
                    {t('Güvenlik notu: Aşırı tükeniş (F / RPE 10) yerine 1-2 tekrar rezerv bırakman önerilir.')}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => addSet(exIdx)}
                  className="w-full rounded-xl bg-subtle py-2 text-xs font-semibold text-fg hover:opacity-90"
                >
                  {t('+ Set Ekle')}
                </button>
              </div>
            );
          })
        )}

        <button
          type="button"
          onClick={() => {
            setReplaceIdx(null);
            setPickerOpen(true);
          }}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-strong bg-card py-4 text-sm font-bold text-accent-text hover:border-accent"
        >
          <Plus className="h-5 w-5" />
          {t('Hareket Ekle')}
        </button>
      </div>

      {showHydration && (
        <div
          className={`fixed inset-x-3 z-40 mx-auto max-w-lg ${
            restEndsAt ? 'bottom-[calc(6.75rem+env(safe-area-inset-bottom))]' : 'bottom-[calc(5rem+env(safe-area-inset-bottom))]'
          }`}
          role="status"
        >
          <div className="flex items-center gap-3 rounded-2xl border border-accent/40 bg-card p-3 shadow-xl">
            <Droplets className="h-5 w-5 shrink-0 text-accent-text" />
            <p className="min-w-0 flex-1 text-xs font-semibold leading-snug text-fg">
              {t('Su molası. Birkaç yudum su iç.')}
            </p>
            <button
              type="button"
              onClick={() => setDismissedCycle(hydrationCycle)}
              className="shrink-0 rounded-lg bg-accent-soft px-3 py-1.5 text-xs font-extrabold text-accent-text"
            >
              {t('Tamam')}
            </button>
          </div>
        </div>
      )}

      <RestTimerBar
        endsAt={restEndsAt}
        totalSeconds={restTotalSec}
        onAdjust={adjustRestTimer}
        onDismiss={() => setRestEndsAt(null)}
      />

      <ExercisePickerModal
        open={pickerOpen}
        multi={replaceIdx === null}
        onClose={() => {
          setPickerOpen(false);
          setReplaceIdx(null);
        }}
        onSelect={handleAddOrReplaceExercises}
      />

      <ExerciseDetailModal
        exerciseId={detailExId}
        profileId={draft.profile_id}
        onClose={() => setDetailExId(null)}
      />

      <PlateCalculatorModal
        open={plateCalcOpen}
        initialWeight={plateCalcWeight}
        initialBarId={plateCalcBarId}
        onClose={() => setPlateCalcOpen(false)}
      />

      {finishModalOpen && (
        <ViewportPortal
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setFinishModalOpen(false)}
          onBackClose={() => setFinishModalOpen(false)}
        >
          <div
            className="max-h-[calc(100%-1rem)] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-line bg-card p-5 space-y-4 sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-fg">{t('Antrenmanı Bitir')}</h2>
              <button
                type="button"
                onClick={() => setFinishModalOpen(false)}
                className="rounded-full bg-subtle p-2 text-fg-secondary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-2xl bg-subtle p-3 text-center">
              <div>
                <div className="text-[10px] uppercase text-muted">{t('Süre')}</div>
                <div className="text-sm font-bold text-accent-text">
                  <ElapsedTime startTime={draft.start_time} />
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-muted">{t('Hacim')}</div>
                <div className="text-sm font-bold text-fg">{formatKg(stats.volume)} kg</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-muted">{t('Tamamlanan')}</div>
                <div className="text-sm font-bold text-emerald-500">
                  {t('{n} set', { n: stats.completedSets })}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-muted">{t('Yakılan')}</div>
                <div className="text-sm font-bold text-orange-500">
                  ~{caloriesBurnedInput.trim() ? Number(caloriesBurnedInput) || 0 : 0} kcal
                </div>
              </div>
            </div>

            {stats.prCount > 0 && (
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/15 py-2.5 text-xs font-extrabold text-amber-500">
                <Trophy className="h-4 w-4" />
                {t('Bugün {n} Yeni Kişisel Rekor (PR)!', { n: stats.prCount })}
              </div>
            )}

            <div className="space-y-2.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted">{t('Başlık')}</label>
                <input
                  type="text"
                  autoComplete="off"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="w-full rounded-xl border border-line bg-input px-3 py-2.5 text-sm font-semibold text-fg outline-none"
                />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="inline-flex items-center gap-1 text-xs font-medium text-muted">
                    <Flame className="h-3.5 w-3.5 text-orange-500" />
                    {t('Tahmini Yakılan Kalori (kcal)')}
                  </label>
                  {caloriesManuallyEdited && (
                    <button
                      type="button"
                      onClick={() => {
                        setCaloriesManuallyEdited(false);
                        setCaloriesBurnedInput(String(estimatedCalories));
                      }}
                      className="text-[11px] font-medium text-accent-text hover:underline"
                    >
                      {t('Tahmine sıfırla')}
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  autoComplete="off"
                  min="0"
                  max="10000"
                  inputMode="numeric"
                  value={caloriesBurnedInput}
                  onChange={(e) => {
                    setCaloriesManuallyEdited(true);
                    setCaloriesBurnedInput(e.target.value);
                  }}
                  placeholder={String(estimatedCalories)}
                  className="w-full rounded-xl border border-line bg-input px-3 py-2 text-sm font-semibold text-fg outline-none"
                />
                <div className="mt-1 text-[11px] text-muted">
                  {t('Otomatik tahmin: {kcal} kcal ({weight})', {
                    kcal: estimatedCalories,
                    weight: latestWeightKg ? `${latestWeightKg} kg` : t('varsayılan 75 kg'),
                  })}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-muted">
                  {t('Antrenman Notu (opsiyonel)')}
                </label>
                <textarea
                  rows={2}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  placeholder={t('Bugün nasıl geçti?')}
                  className="w-full rounded-xl border border-line bg-input px-3 py-2 text-sm text-fg outline-none"
                />
              </div>
            </div>

            {draft.routine_id && (
              <label className="flex items-center gap-3 rounded-2xl border border-line bg-subtle p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={updateRoutineOnSave}
                  onChange={(e) => setUpdateRoutineOnSave(e.target.checked)}
                  className="h-4 w-4 rounded accent-blue-500"
                />
                <div className="text-xs">
                  <div className="font-semibold text-fg">
                    {t('Rutin değerlerini bu antrenmana göre güncelle')}
                  </div>
                  <div className="text-muted">
                    {t('Kilo, not, dinlenme ve düzenlemeler şablona işlenir; tiklenmeyen set veya hareketler silinmez.')}
                  </div>
                </div>
              </label>
            )}

            <button
              type="button"
              disabled={saving}
              onClick={finishWorkout}
              className="w-full rounded-2xl bg-emerald-500 py-3.5 text-sm font-extrabold text-white active:scale-[0.99] disabled:opacity-50"
            >
              {saving ? t('Kaydediliyor...') : t('Antrenmanı Kaydet')}
            </button>
          </div>
        </ViewportPortal>
      )}
    </div>
  );
}
