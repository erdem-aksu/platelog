import { describe, expect, it } from 'vitest';
import { normalizeWeekdays, parseWeekdays, weekdaysFromTitle } from '../../src/lib/routine-day';

describe('weekdaysFromTitle', () => {
  it('reads Turkish and English day names', () => {
    expect(weekdaysFromTitle('Salı - İtiş')).toEqual([2]);
    expect(weekdaysFromTitle('Cumartesi - Üst Vücut')).toEqual([6]);
    expect(weekdaysFromTitle('Kardiyo (Pzt & Çar)')).toEqual([1, 3]);
    expect(weekdaysFromTitle('PUSH - FRIDAY / Monday')).toEqual([1, 5]);
  });

  it('ignores titles without a day and word stems that only look like days', () => {
    expect(weekdaysFromTitle('Salıncak Sal Cum Sat Sun')).toEqual([]);
  });
});

describe('weekday helpers', () => {
  it('drops invalid values, duplicates and sorts', () => {
    expect(normalizeWeekdays([3, 1, 3, 7, -1, 2.5, '4'])).toEqual([1, 3]);
    expect(parseWeekdays('not json')).toEqual([]);
    expect(parseWeekdays('[4,1]')).toEqual([1, 4]);
  });
});
