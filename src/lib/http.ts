import { NextResponse } from 'next/server';
import { t } from './i18n';
import { ValidationError } from './validation';

/**
 * Builds an error response. For 5xx errors in production, internal error
 * details are not leaked to the client; they are written to the server log.
 */
export function errorResponse(err: unknown, status = 500): NextResponse {
  if (err instanceof ValidationError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  const message = err instanceof Error ? err.message : String(err);
  if (status >= 500) {
    console.error('[PlateLog API]', err);
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json({ error: t('Sunucu hatası oluştu.') }, { status });
    }
  }
  return NextResponse.json({ error: message }, { status });
}
