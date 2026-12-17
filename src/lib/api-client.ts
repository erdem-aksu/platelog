import { handleBrowserApi } from './browser-db';
import { getLocale, LOCALE_HEADER } from './i18n';

export const IS_BROWSER_STORAGE = process.env.NEXT_PUBLIC_STORAGE_MODE === 'browser';
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

export function withBasePath(assetPath: string): string {
  if (!assetPath) return assetPath;
  if (/^(https?:|data:|blob:)/i.test(assetPath)) return assetPath;
  const normalized = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  if (!BASE_PATH) return normalized;
  if (normalized.startsWith(`${BASE_PATH}/`)) return normalized;
  return `${BASE_PATH}${normalized}`;
}

export async function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  if (IS_BROWSER_STORAGE && input.startsWith('/api/')) {
    return handleBrowserApi(input, init);
  }
  if (input.startsWith('/api/')) {
    // Lets the server produce error and suggestion messages in the UI language.
    const headers = new Headers(init?.headers);
    headers.set(LOCALE_HEADER, getLocale());
    return fetch(input, { ...init, headers });
  }
  return fetch(input, init);
}
