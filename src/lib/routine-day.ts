import { msg } from './i18n';

/** Day names indexed like Date.getDay() (0 = Sunday); translate with t() when shown. */
export const WEEKDAY_NAMES = [
  msg('Pazar'),
  msg('Pazartesi'),
  msg('Salı'),
  msg('Çarşamba'),
  msg('Perşembe'),
  msg('Cuma'),
  msg('Cumartesi'),
];

/** Chip order and labels for pickers, Monday first. */
export const WEEKDAY_CHIPS: Array<{ day: number; label: string }> = [
  { day: 1, label: msg('Pzt') },
  { day: 2, label: msg('Sal') },
  { day: 3, label: msg('Çar') },
  { day: 4, label: msg('Per') },
  { day: 5, label: msg('Cum') },
  { day: 6, label: msg('Cmt') },
  { day: 0, label: msg('Paz') },
];

const DAY_BY_WORD = new Map<string, number>([
  ['pazar', 0], ['pazartesi', 1], ['salı', 2], ['çarşamba', 3], ['perşembe', 4], ['cuma', 5], ['cumartesi', 6],
  ['paz', 0], ['pzt', 1], ['çar', 3], ['per', 4], ['cmt', 6],
  ['sunday', 0], ['monday', 1], ['tuesday', 2], ['wednesday', 3], ['thursday', 4], ['friday', 5], ['saturday', 6],
]);

/**
 * Weekdays named in a routine title such as "Salı - İtiş" or "Push (Monday & Friday)". Used to fill in
 * routines that predate the weekdays field and to preselect days for a new routine. Short forms that are
 * also ordinary words ("Sal", "Cum", "Sat", "Sun") are left out.
 */
export function weekdaysFromTitle(title: string): number[] {
  const days: number[] = [];
  for (const word of title.split(/[^\p{L}]+/u)) {
    // Both casings: Turkish rules turn "I" into "ı", which would break "FRIDAY".
    const day = DAY_BY_WORD.get(word.toLocaleLowerCase('tr-TR')) ?? DAY_BY_WORD.get(word.toLowerCase());
    if (day !== undefined) days.push(day);
  }
  return normalizeWeekdays(days);
}

/** Routines planned for `weekday` first; otherwise the saved order is kept. Display only. */
export function todayFirst<T extends { weekdays: number[] }>(routines: T[], weekday: number): T[] {
  return [...routines.filter((r) => r.weekdays.includes(weekday)), ...routines.filter((r) => !r.weekdays.includes(weekday))];
}

export function normalizeWeekdays(days: unknown): number[] {
  if (!Array.isArray(days)) return [];
  const valid = days.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6);
  return [...new Set(valid)].sort((a, b) => a - b);
}

export function parseWeekdays(raw: unknown): number[] {
  if (typeof raw !== 'string' || !raw) return [];
  try {
    return normalizeWeekdays(JSON.parse(raw));
  } catch {
    return [];
  }
}
