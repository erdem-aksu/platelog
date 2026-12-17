import { describe, expect, it } from 'vitest';
import { formatLastSession, isSessionToday, summarizeRoutineHistory } from '../../src/components/home/routine-history';

const session = (routine_id: string, start: string, minutes: number) => ({
  routine_id,
  start_time: start,
  end_time: new Date(Date.parse(start) + minutes * 60000).toISOString(),
});

describe('summarizeRoutineHistory', () => {
  it('keeps the newest start and the median of the last three plausible durations', () => {
    const info = summarizeRoutineHistory([
      session('a', '2026-03-09T10:00:00Z', 1),
      session('a', '2026-03-07T10:00:00Z', 50),
      session('a', '2026-03-05T10:00:00Z', 70),
      session('a', '2026-03-03T10:00:00Z', 60),
      session('a', '2026-03-01T10:00:00Z', 200),
    ]).get('a');
    expect(info).toEqual({ lastStart: '2026-03-09T10:00:00Z', typicalMinutes: 60 });
  });
});

describe('session day labels', () => {
  const now = new Date(2026, 2, 10, 0, 30);

  it('compares local calendar days', () => {
    expect(isSessionToday(new Date(2026, 2, 10, 0, 5).toISOString(), now)).toBe(true);
    expect(isSessionToday(new Date(2026, 2, 9, 23, 55).toISOString(), now)).toBe(false);
    expect(formatLastSession('not a date', now)).toBeNull();
  });
});
