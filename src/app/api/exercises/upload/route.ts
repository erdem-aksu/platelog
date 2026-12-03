import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { getDbPath } from '@/lib/db';
import { errorResponse } from '@/lib/http';

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB
// Toplam yükleme klasörü kotası (MB). Disk doldurma saldırılarına karşı koruma.
const MAX_TOTAL_BYTES = (Number(process.env.PLATELOG_UPLOADS_MAX_MB) || 500) * 1024 * 1024;

/** Dosya içeriğinin ilk baytlarına bakarak gerçek görsel türünü belirler. */
function detectImageExt(buf: Buffer): string | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return '.jpg';
  if (
    buf.length >= 8 &&
    buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return '.png';
  }
  if (buf.length >= 6) {
    const head = buf.subarray(0, 6).toString('ascii');
    if (head === 'GIF87a' || head === 'GIF89a') return '.gif';
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return '.webp';
  }
  return null;
}

function uploadsDirSize(dir: string): number {
  let total = 0;
  try {
    for (const name of fs.readdirSync(dir)) {
      try {
        total += fs.statSync(path.join(dir, name)).size;
      } catch {}
    }
  } catch {}
  return total;
}

export function getUploadsDir(): string {
  return path.join(path.dirname(getDbPath()), 'uploads');
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Yüklenecek görsel dosyası bulunamadı.' }, { status: 400 });
    }

    if (file.size <= 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: 'Görsel boyutu en fazla 8 MB olabilir.' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = detectImageExt(buffer);
    if (!ext) {
      return NextResponse.json(
        { error: 'Yalnızca JPG, PNG, WebP veya GIF görselleri desteklenir.' },
        { status: 400 }
      );
    }

    const uploadsDir = getUploadsDir();
    fs.mkdirSync(uploadsDir, { recursive: true });
    if (uploadsDirSize(uploadsDir) + buffer.length > MAX_TOTAL_BYTES) {
      return NextResponse.json({ error: 'Yükleme kotası doldu.' }, { status: 507 });
    }

    const filename = `ex-${crypto.randomUUID()}${ext}`;
    const destPath = path.join(uploadsDir, filename);
    fs.writeFileSync(destPath, buffer);

    return NextResponse.json({ url: `/api/uploads/${filename}` }, { status: 201 });
  } catch (err) {
    return errorResponse(err, 500);
  }
}
