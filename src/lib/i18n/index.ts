/**
 * Lightweight i18n layer. The key is the Turkish text itself: it is returned
 * as is in Turkish, and looked up in the `./en/*` dictionaries in English.
 *
 * - `{name}` placeholders are filled from `params`.
 * - If the same Turkish text needs different English translations, use a
 *   `context::Text` key; the prefix is not shown in Turkish.
 * - `t()` must not be called at module level (the locale is not known yet).
 */
import { EN } from './en';

export type Locale = 'tr' | 'en';
export type TranslationParams = Record<string, string | number>;
export type Translation = string | ((params: TranslationParams) => string);
export type Dictionary = Record<string, Translation>;

export const LOCALE_STORAGE_KEY = 'platelog_locale';
export const LOCALE_HEADER = 'x-platelog-locale';

let activated = false;
let serverResolver: (() => Locale | undefined) | null = null;

export function isLocale(value: unknown): value is Locale {
  return value === 'tr' || value === 'en';
}

/** The stored preference; otherwise the browser language (tr if Turkish, else en). */
export function detectLocale(): Locale {
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isLocale(stored)) return stored;
  } catch {
    // storage may be unavailable
  }
  const language = window.navigator.languages?.[0] || window.navigator.language || 'tr';
  return /^tr\b/i.test(language) ? 'tr' : 'en';
}

/**
 * The server HTML is rendered in Turkish, so the client returns 'tr' until
 * hydration is done. `I18nProvider` calls this in its first layout effect.
 */
export function activateLocale(): Locale {
  activated = true;
  return getLocale();
}

export function setServerLocaleResolver(resolver: () => Locale | undefined): void {
  serverResolver = resolver;
}

export function getLocale(): Locale {
  if (typeof window === 'undefined') return serverResolver?.() ?? 'tr';
  return activated ? detectLocale() : 'tr';
}

export function setLocale(locale: Locale): void {
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // ignore
  }
  // Rebuild everything with the new locale, including module-level caches.
  window.location.reload();
}

/** BCP 47 tag for `Intl` and `toLocale*` calls. */
export function localeTag(): 'tr-TR' | 'en-US' {
  return getLocale() === 'en' ? 'en-US' : 'tr-TR';
}

/**
 * For case-insensitive search. In English the Turkish İ/ı letters also count
 * as "i", so Turkish food names can be found in the English UI too.
 */
export function foldSearch(value: string): string {
  if (getLocale() === 'tr') return value.toLocaleLowerCase('tr-TR');
  return value.replace(/[İı]/g, 'i').toLowerCase();
}

/**
 * Marks a key that is translated later through `t(variable)`, so that
 * `npm run i18n` and the tests can see it. Returns the text unchanged and is
 * safe at module level.
 */
export function msg<Key extends string>(key: Key): Key {
  return key;
}

export function t(key: string, params?: TranslationParams): string {
  const entry = getLocale() === 'en' ? EN[key] : undefined;
  if (typeof entry === 'function') return entry(params ?? {});
  // An empty stub added by `npm run i18n` falls back to the Turkish text.
  const template = entry || key.replace(/^[a-z_]+::/, '');
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match
  );
}
