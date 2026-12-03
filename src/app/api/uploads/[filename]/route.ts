import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { getDbPath } from '@/lib/db';
import { errorResponse } from '@/lib/http';

const MIME_BY_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

export async function GET(
  _req: Request,
  context: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await context.params;
    if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
      return NextResponse.json({ error: 'Geçersiz dosya adı.' }, { status: 400 });
    }

    const ext = path.extname(filename).toLowerCase();
    const contentType = MIME_BY_EXT[ext];
    if (!contentType) {
      return NextResponse.json({ error: 'Desteklenmeyen dosya türü.' }, { status: 400 });
    }

    const uploadsDir = path.join(path.dirname(getDbPath()), 'uploads');
    const fullPath = path.join(uploadsDir, filename);
    if (!fs.existsSync(fullPath)) {
      return NextResponse.json({ error: 'Dosya bulunamadı.' }, { status: 404 });
    }

    const bytes = fs.readFileSync(fullPath);
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
        'Content-Disposition': 'inline',
      },
    });
  } catch (err) {
    return errorResponse(err, 500);
  }
}
