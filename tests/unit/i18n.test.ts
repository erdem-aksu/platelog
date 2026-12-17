import { afterEach, describe, expect, it, vi } from 'vitest';
import { scan } from '../../scripts/i18n.mjs';
import { foldSearch, localeTag, t } from '../../src/lib/i18n';
import { EN } from '../../src/lib/i18n/en';
import { withLocale } from '../../src/lib/i18n/server';

type Node = { type: string; [key: string]: any };

/** Uses the server wrapper so that `t()` follows the request locale. */
function inLocale<T>(locale: string, fn: () => T): T {
  const request = new Request('http://localhost', { headers: { 'x-platelog-locale': locale } });
  return withLocale(() => fn())(request);
}

describe('i18n', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('has a non-empty English entry for every t() and msg() key', () => {
    const { missing, empty } = scan();
    expect(missing).toEqual([]);
    expect(empty).toEqual([]);
  });

  it('has no duplicate or unused dictionary keys', () => {
    const { duplicates, unused } = scan();
    expect(duplicates).toEqual([]);
    // An unused key is either dead or a constant that is missing its msg() marker.
    expect(unused).toEqual([]);
  });

  it('keeps the same placeholders in string translations', () => {
    const names = (text: string) => [...new Set(text.match(/\{\w+\}/g) ?? [])].sort();
    const unknown = Object.entries(EN).filter(
      ([key, value]) =>
        typeof value === 'string' && names(value).some((name) => !names(key).includes(name))
    );
    expect(unknown).toEqual([]);
  });

  it('defaults to Turkish and follows the request locale on the server', () => {
    expect(t('Kaydet')).toBe('Kaydet');
    expect(localeTag()).toBe('tr-TR');
    expect(inLocale('en', () => t('Kaydet'))).toBe('Save');
    expect(inLocale('de', () => t('Kaydet'))).toBe('Kaydet');
    expect(inLocale('en', () => foldSearch('İncir'))).toBe('incir');
  });

  it('picks the browser language unless the user chose one', async () => {
    const run = async (language: string, stored: string | null) => {
      vi.resetModules();
      vi.stubGlobal('window', {
        navigator: { language, languages: [language] },
        localStorage: { getItem: () => stored },
      });
      const i18n = await import('../../src/lib/i18n');
      return i18n.activateLocale();
    };
    expect(await run('tr-TR', null)).toBe('tr');
    expect(await run('de-DE', null)).toBe('en');
    expect(await run('tr-TR', 'en')).toBe('en');
    expect(await run('en-US', 'tr')).toBe('tr');
  });
});
