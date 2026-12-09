import { describe, expect, it } from 'vitest';
import { estimateWorkoutCalories } from '../../src/lib/nutrition';

const doneSets = (n: number) => Array.from({ length: n }, () => ({ completed: true }));
const cardio = (n: number) => ({ primary_muscle_group: 'cardio', sets: doneSets(n) });
const strength = (n: number) => ({ primary_muscle_group: 'chest', sets: doneSets(n) });

describe('estimateWorkoutCalories', () => {
  it('estimates Zone-2 cycling at 89 kg as net calories', () => {
    // Gross 6.5 MET * 89 kg * 40/60 h = 386; minus resting 1 MET share -> 326.
    expect(
      estimateWorkoutCalories({ durationMinutes: 40, weightKg: 89, exercises: [cardio(1)] })
    ).toBe(326);
  });

  it('uses the 75 kg default when no weight is provided', () => {
    expect(
      estimateWorkoutCalories({ durationMinutes: 40, weightKg: null, exercises: [cardio(1)] })
    ).toBe(275);
  });

  it('caps strength MET at 5.0 and subtracts the resting share', () => {
    // 24 sets/60 min would hit the old 6.0 cap; now gross 5.0, net 4.0 * 89 kg.
    expect(
      estimateWorkoutCalories({ durationMinutes: 60, weightKg: 89, exercises: [strength(24)] })
    ).toBe(356);
  });

  it('scales with set density below the cap', () => {
    // 6 sets/60 min: gross 4.65 MET, net 3.65 * 75 kg = 274.
    expect(
      estimateWorkoutCalories({ durationMinutes: 60, weightKg: 75, exercises: [strength(6)] })
    ).toBe(274);
  });

  it('blends cardio and strength by set share', () => {
    // Half cardio sets: gross (5.0 + 6.5) / 2 = 5.75 MET, net 4.75 * 75 kg * 0.5 h = 178.
    expect(
      estimateWorkoutCalories({
        durationMinutes: 30,
        weightKg: 75,
        exercises: [strength(5), cardio(5)],
      })
    ).toBe(178);
  });

  it('falls back to 3 minutes per set when duration is missing', () => {
    expect(
      estimateWorkoutCalories({ durationMinutes: 0, weightKg: 75, exercises: [strength(10)] })
    ).toBe(150);
  });

  it('counts only completed sets when any set is completed', () => {
    const sets = [
      ...doneSets(5),
      ...Array.from({ length: 5 }, () => ({ completed: false })),
    ];
    expect(
      estimateWorkoutCalories({
        durationMinutes: 60,
        weightKg: 75,
        exercises: [{ primary_muscle_group: 'chest', sets }],
      })
    ).toBe(269);
  });
});
