import { NextResponse } from 'next/server';

/**
 * Hata yanıtı üretir. 5xx hatalarında production ortamında iç hata
 * ayrıntıları istemciye sızdırılmaz; ayrıntı sunucu loguna yazılır.
 */
export function errorResponse(err: unknown, status = 500): NextResponse {
  const message = err instanceof Error ? err.message : String(err);
  if (status >= 500) {
    console.error('[PlateLog API]', err);
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json({ error: 'Sunucu hatası oluştu.' }, { status });
    }
  }
  return NextResponse.json({ error: message }, { status });
}
