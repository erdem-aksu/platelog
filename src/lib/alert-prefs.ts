/** Sound and vibration switches for workout alerts. Stored per device, like the language. */
export interface AlertPrefs {
  sound: boolean;
  vibration: boolean;
}

const KEY = 'platelog_alerts';

export function readAlertPrefs(): AlertPrefs {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) || '{}') as Partial<AlertPrefs>;
    return { sound: parsed.sound !== false, vibration: parsed.vibration !== false };
  } catch {
    return { sound: true, vibration: true };
  }
}

export function writeAlertPrefs(prefs: AlertPrefs): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // Storage unavailable: the choice only lasts for this page.
  }
}

export function vibrate(pattern: number | number[]): void {
  try {
    if (readAlertPrefs().vibration) navigator.vibrate?.(pattern);
  } catch {
    // Devices without vibration support.
  }
}