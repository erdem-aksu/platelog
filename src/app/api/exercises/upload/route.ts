import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { getDbPath } from '@/lib/db';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';
import { t } from '@/lib/i18n';

const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB
// Total upload folder quota (MB). Protects against disk-filling attacks.
const MAX_TOTAL_BYTES = (Number(process.env.PLATELOG_UPLOADS_MAX_MB) || 500) * 1024 * 1024;

/** Determines the real image type from the first bytes of the file. */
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

/** Detect common video containers from their file signatures. */
function detectVideoExt(buf: Buffer): string | null {
  if (buf.length >= 12 && buf.subarray(4, 8).toString('ascii') === 'ftyp') {
    return buf.subarray(8, 12).toString('ascii') === 'qt  ' ? '.mov' : '.mp4';
  }
  if (buf.length >= 4 && buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
    return '.webm';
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

async function handlePOST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: t('Yüklenecek dosya bulunamadı.') }, { status: 400 });
    }

    if (file.size <= 0 || file.size > MAX_VIDEO_BYTES) {
      return NextResponse.json(
        { error: t('Dosya boyutu görsel için en fazla 8 MB, video için 50 MB olabilir.') },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const imageExt = detectImageExt(buffer);
    const videoExt = imageExt ? null : detectVideoExt(buffer);
    const ext = imageExt || videoExt;
    if (!ext) {
      return NextResponse.json(
        { error: t('Yalnızca JPG, PNG, WebP, GIF görselleri veya MP4, MOV, WebM videoları desteklenir.') },
        { status: 400 }
      );
    }
    if (imageExt && buffer.length > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: t('Görsel boyutu en fazla 8 MB olabilir.') }, { status: 400 });
    }

    const uploadsDir = getUploadsDir();
    fs.mkdirSync(uploadsDir, { recursive: true });
    if (uploadsDirSize(uploadsDir) + buffer.length > MAX_TOTAL_BYTES) {
      return NextResponse.json({ error: t('Yükleme kotası doldu.') }, { status: 507 });
    }

    const filename = `ex-${crypto.randomUUID()}${ext}`;
    const destPath = path.join(uploadsDir, filename);
    fs.writeFileSync(destPath, buffer);

    return NextResponse.json(
      { url: `/api/uploads/${filename}`, kind: videoExt ? 'video' : 'image' },
      { status: 201 }
    );
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export const POST = withLocale(handlePOST);
