import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { NextResponse } from 'next/server';
import { getDbPath } from '@/lib/db';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';
import { t } from '@/lib/i18n';

const MIME_BY_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
};

/** Streams a file (optionally an inclusive byte range) without loading it into memory. */
function streamFile(fullPath: string, start?: number, end?: number): ReadableStream<Uint8Array> {
  const nodeStream = fs.createReadStream(fullPath, start === undefined ? undefined : { start, end });
  return Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;
}

async function handleGET(
  req: Request,
  context: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await context.params;
    if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
      return NextResponse.json({ error: t('Geçersiz dosya adı.') }, { status: 400 });
    }

    const ext = path.extname(filename).toLowerCase();
    const contentType = MIME_BY_EXT[ext];
    if (!contentType) {
      return NextResponse.json({ error: t('Desteklenmeyen dosya türü.') }, { status: 400 });
    }

    const uploadsDir = path.join(path.dirname(getDbPath()), 'uploads');
    const fullPath = path.join(uploadsDir, filename);
    if (!fs.existsSync(fullPath)) {
      return NextResponse.json({ error: t('Dosya bulunamadı.') }, { status: 404 });
    }

    const size = fs.statSync(fullPath).size;
    const baseHeaders: Record<string, string> = {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Content-Disposition': 'inline',
      'Accept-Ranges': 'bytes',
    };

    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') ?? '');
    if (range && (range[1] || range[2])) {
      const start = range[1] ? Number(range[1]) : Math.max(size - Number(range[2]), 0);
      const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      if (start > end || start >= size) {
        return new NextResponse(null, {
          status: 416,
          headers: { ...baseHeaders, 'Content-Range': `bytes */${size}` },
        });
      }
      return new NextResponse(streamFile(fullPath, start, end), {
        status: 206,
        headers: {
          ...baseHeaders,
          'Content-Range': `bytes ${start}-${end}/${size}`,
          'Content-Length': String(end - start + 1),
        },
      });
    }

    return new NextResponse(streamFile(fullPath), {
      status: 200,
      headers: { ...baseHeaders, 'Content-Length': String(size) },
    });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export const GET = withLocale(handleGET);
