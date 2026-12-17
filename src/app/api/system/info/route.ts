import os from 'node:os';
import { NextRequest, NextResponse } from 'next/server';
import { getDatabaseBackupStatus, getDb, getDbPath } from '@/lib/db';
import { withLocale } from '@/lib/i18n/server';
import { t } from '@/lib/i18n';

function isPrivateOrLoopbackHost(rawHost: string | null): boolean {
  if (!rawHost) return false;
  const trimmed = rawHost.trim().toLowerCase();
  let hostname = trimmed;

  if (trimmed.startsWith('[')) {
    const endIdx = trimmed.indexOf(']');
    hostname = endIdx !== -1 ? trimmed.slice(1, endIdx) : trimmed;
  } else {
    const colonIdx = trimmed.indexOf(':');
    hostname = colonIdx !== -1 ? trimmed.slice(0, colonIdx) : trimmed;
  }

  if (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname.endsWith('.local')
  ) {
    return true;
  }

  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(hostname);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (a === 10 || a === 127) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
  }

  return false;
}

function isLocalEnvironment(req: NextRequest): boolean {
  // Never expose network interfaces, DB path, or port in production (server/Docker)
  if (process.env.NODE_ENV === 'production') {
    return false;
  }

  // Even in development, block exposure when accessed through a public reverse proxy/tunnel
  const forwardedHost = req.headers.get('x-forwarded-host');
  if (forwardedHost && !isPrivateOrLoopbackHost(forwardedHost)) {
    return false;
  }

  const forwardedFor = req.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const firstIp = forwardedFor.split(',')[0]?.trim() || '';
    if (firstIp && !isPrivateOrLoopbackHost(firstIp)) {
      return false;
    }
  }

  return isPrivateOrLoopbackHost(req.headers.get('host'));
}

async function handleGET(req: NextRequest) {
  try {
    const db = getDb();
    const counts = {
      profiles: Number(db.prepare('SELECT COUNT(*) AS c FROM profiles').get()?.c ?? 0),
      exercises: Number(db.prepare('SELECT COUNT(*) AS c FROM exercise_templates').get()?.c ?? 0),
      images: Number(
        db
          .prepare('SELECT COUNT(*) AS c FROM exercise_templates WHERE thumbnail_url IS NOT NULL')
          .get()?.c ?? 0
      ),
      videos: Number(
        db
          .prepare('SELECT COUNT(*) AS c FROM exercise_templates WHERE video_url IS NOT NULL')
          .get()?.c ?? 0
      ),
      routines: Number(db.prepare('SELECT COUNT(*) AS c FROM routines').get()?.c ?? 0),
      workouts: Number(db.prepare('SELECT COUNT(*) AS c FROM workouts').get()?.c ?? 0),
    };
    const backup = getDatabaseBackupStatus();

    if (!isLocalEnvironment(req)) {
      return NextResponse.json({
        isLocal: false,
        counts,
        backup,
      });
    }

    const interfaces = os.networkInterfaces();
    const addresses: Array<{ name: string; address: string; url: string }> = [];
    const port = process.env.PORT || '3000';

    for (const [name, list] of Object.entries(interfaces)) {
      if (!list) continue;
      for (const iface of list) {
        if (iface.family === 'IPv4' && !iface.internal) {
          addresses.push({
            name,
            address: iface.address,
            url: `http://${iface.address}:${port}`,
          });
        }
      }
    }

    return NextResponse.json({
      isLocal: true,
      port,
      dbPath: getDbPath(),
      addresses,
      counts,
      backup,
    });
  } catch (err) {
    const message =
      process.env.NODE_ENV === 'production'
        ? t('Sistem bilgisi alınamadı.')
        : (err as Error).message;
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export const GET = withLocale(handleGET);
