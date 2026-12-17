/** Server only: carries the request's locale to `t()` via AsyncLocalStorage. */
import { AsyncLocalStorage } from 'node:async_hooks';
import { isLocale, LOCALE_HEADER, setServerLocaleResolver, type Locale } from './index';

const globalStore = globalThis as unknown as { __platelogLocale?: AsyncLocalStorage<Locale> };
const store = (globalStore.__platelogLocale ??= new AsyncLocalStorage<Locale>());

setServerLocaleResolver(() => store.getStore());

/** Stays 'tr' without the header, so behaviour is unchanged for direct API users. */
export function requestLocale(request: Request | undefined): Locale {
  const value = request?.headers.get(LOCALE_HEADER);
  return isLocale(value) ? value : 'tr';
}

export function withLocale<Req extends Request, Rest extends unknown[], Res>(
  handler: (request: Req, ...rest: Rest) => Res
): (request: Req, ...rest: Rest) => Res {
  return (request, ...rest) => store.run(requestLocale(request), () => handler(request, ...rest));
}
