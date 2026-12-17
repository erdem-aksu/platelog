import crypto from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Optional in-app HTTP Basic Auth.
 * If PLATELOG_BASIC_AUTH_USER and PLATELOG_BASIC_AUTH_PASSWORD are set, every
 * request (pages + /api/*) requires authentication. Otherwise it does nothing
 * (for those using Basic Auth on a reverse proxy).
 *
 * When OAuth is enabled, the OAuth/MCP endpoints are exempt from this protection;
 * access to /authorize should be restricted at the reverse proxy/WAF. When OAuth
 * is disabled, MCP is exempt only if PLATELOG_MCP_TOKEN is set.
 */
function digest(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function safeEqual(a: string, b: string): boolean {
  return crypto.timingSafeEqual(digest(a), digest(b));
}

export function proxy(req: NextRequest) {
  const user = process.env.PLATELOG_BASIC_AUTH_USER ?? '';
  const pass = process.env.PLATELOG_BASIC_AUTH_PASSWORD ?? '';
  if (!user || !pass) return NextResponse.next();

  const pathname = req.nextUrl.pathname;
  const oauthEnabled = Boolean(process.env.PLATELOG_OAUTH_ISSUER?.trim());
  const oauthEndpoints = new Set([
    '/authorize',
    '/register',
    '/token',
    '/revoke',
    '/.well-known/oauth-authorization-server',
    '/.well-known/oauth-protected-resource',
    '/.well-known/oauth-protected-resource/api/mcp',
  ]);
  if (oauthEnabled && oauthEndpoints.has(pathname)) {
    return NextResponse.next();
  }

  if (
    pathname === '/api/mcp' &&
    (oauthEnabled || process.env.PLATELOG_MCP_TOKEN?.trim())
  ) {
    return NextResponse.next();
  }

  const header = req.headers.get('authorization') ?? '';
  if (header.toLowerCase().startsWith('basic ')) {
    try {
      const decoded = Buffer.from(header.slice(6).trim(), 'base64').toString('utf8');
      const idx = decoded.indexOf(':');
      if (idx !== -1) {
        const okUser = safeEqual(decoded.slice(0, idx), user);
        const okPass = safeEqual(decoded.slice(idx + 1), pass);
        if (okUser && okPass) return NextResponse.next();
      }
    } catch {
      // invalid header -> 401
    }
  }

  return new NextResponse('Authentication required', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="PlateLog", charset="UTF-8"' },
  });
}

export const config = {
  matcher: '/((?!_next/static|_next/image).*)',
};