import crypto from 'node:crypto';
import { getDb, withTransaction } from './db';

const ACCESS_TOKEN_TTL_SECONDS = 60 * 60;
const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;
const AUTHORIZATION_CODE_TTL_MS = 5 * 60 * 1000;
const PENDING_AUTHORIZATION_TTL_MS = 10 * 60 * 1000;
const MAX_REQUEST_BODY_BYTES = 32 * 1024;
const MAX_REGISTERED_CLIENTS = 100;
const OAUTH_SCOPES = ['mcp', 'mcp:tools'];

interface OAuthConfig {
  issuer: string;
  resource: string;
}

interface OAuthClient {
  client_id: string;
  client_id_issued_at: number;
  client_name?: string;
  redirect_uris: string[];
  grant_types: string[];
  response_types: string[];
  token_endpoint_auth_method: 'none' | 'client_secret_basic' | 'client_secret_post';
  client_secret_hash?: string;
}

function config(): OAuthConfig | null {
  const rawIssuer = process.env.PLATELOG_OAUTH_ISSUER?.trim();
  if (!rawIssuer) return null;

  let url: URL;
  try {
    url = new URL(rawIssuer);
  } catch {
    throw new Error('PLATELOG_OAUTH_ISSUER must be an absolute URL.');
  }
  const localHttp = url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (
    (url.protocol !== 'https:' && !localHttp) ||
    (url.pathname !== '/' && url.pathname !== '') ||
    url.search ||
    url.hash ||
    url.username ||
    url.password
  ) {
    throw new Error('PLATELOG_OAUTH_ISSUER must be an HTTPS origin (HTTP is allowed only for localhost).');
  }

  const issuer = url.origin;
  return { issuer, resource: `${issuer}/api/mcp` };
}

export function isOAuthEnabled(): boolean {
  return Boolean(process.env.PLATELOG_OAUTH_ISSUER?.trim());
}

function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders?: HeadersInit
): Response {
  const headers = new Headers(extraHeaders);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.set('Cache-Control', 'no-store');
  headers.set('Pragma', 'no-cache');
  headers.set('Access-Control-Allow-Origin', '*');
  headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  return new Response(JSON.stringify(body), { status, headers });
}

function oauthError(error: string, description: string, status = 400): Response {
  return jsonResponse({ error, error_description: description }, status);
}

export function oauthPreflightResponse(): Response {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Max-Age': '86400',
    },
  });
}

function sha256(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('base64url');
}

function safeEqual(a: string, b: string): boolean {
  const aBuffer = Buffer.from(a, 'utf8');
  const bBuffer = Buffer.from(b, 'utf8');
  return aBuffer.length === bBuffer.length && crypto.timingSafeEqual(aBuffer, bBuffer);
}

function randomToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

function isLoopbackHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.localhost');
}

function validRedirectUri(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.username || url.password || url.hash) return false;
    if (url.protocol === 'https:') return true;
    return url.protocol === 'http:' && isLoopbackHostname(url.hostname);
  } catch {
    return false;
  }
}

function redirectUriMatches(requested: string, registered: string[]): boolean {
  return registered.some((entry) => {
    if (requested === entry) return true;
    try {
      const requestUrl = new URL(requested);
      const registeredUrl = new URL(entry);
      return (
        requestUrl.protocol === 'http:' &&
        registeredUrl.protocol === 'http:' &&
        isLoopbackHostname(requestUrl.hostname) &&
        isLoopbackHostname(registeredUrl.hostname) &&
        requestUrl.hostname === registeredUrl.hostname &&
        requestUrl.pathname === registeredUrl.pathname &&
        requestUrl.search === registeredUrl.search
      );
    } catch {
      return false;
    }
  });
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case '&': return '&amp;';
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '"': return '&quot;';
      default: return '&#39;';
    }
  });
}

// No form-action: Chrome checks it across the whole redirect chain after a
// form POST, which would block the 303 to the client's redirect_uri (e.g. Gemini).
// The form only posts to /authorize itself and redirect_uri is client-validated.
function htmlResponse(content: string, status = 200): Response {
  return new Response(content, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    },
  });
}

function clientById(clientId: string): OAuthClient | undefined {
  const row = getDb().prepare(
    'SELECT metadata_json, client_secret_hash FROM oauth_clients WHERE client_id = ?'
  ).get(clientId);
  if (!row || typeof row.metadata_json !== 'string') return undefined;
  try {
    const client = JSON.parse(row.metadata_json) as OAuthClient;
    if (
      client.token_endpoint_auth_method !== 'none' &&
      client.token_endpoint_auth_method !== 'client_secret_basic' &&
      client.token_endpoint_auth_method !== 'client_secret_post'
    ) return undefined;
    return {
      ...client,
      ...(typeof row.client_secret_hash === 'string'
        ? { client_secret_hash: row.client_secret_hash }
        : {}),
    };
  } catch (error) {
    console.error('[PlateLog OAuth] Invalid registered-client record:', error);
    throw new Error('Registered client data is invalid.');
  }
}

function removeExpiredRecords(now = Date.now()): void {
  const db = getDb();
  db.prepare('DELETE FROM oauth_pending_authorizations WHERE expires_at <= ?').run(now);
  db.prepare('DELETE FROM oauth_authorization_codes WHERE expires_at <= ?').run(now);
  db.prepare('DELETE FROM oauth_tokens WHERE expires_at <= ?').run(now);
  db.prepare('DELETE FROM oauth_rate_limits WHERE window_started_at < ?').run(now - 24 * 60 * 60 * 1000);
}

function requestIp(request: Request): string {
  const forwarded = request.headers.get('cf-connecting-ip') || 'unknown';
  return forwarded.slice(0, 100);
}

function enforceRateLimit(
  request: Request,
  endpoint: string,
  max: number,
  windowMs: number,
  global = false
): boolean {
  const now = Date.now();
  const key = `${endpoint}:${global ? 'global' : requestIp(request)}`;
  const db = getDb();
  return withTransaction(db, () => {
    const row = db.prepare(
      'SELECT window_started_at, request_count FROM oauth_rate_limits WHERE bucket_key = ?'
    ).get(key);
    const windowStartedAt = Number(row?.window_started_at ?? 0);
    const count = Number(row?.request_count ?? 0);
    if (row && now - windowStartedAt < windowMs && count >= max) return false;
    if (!row || now - windowStartedAt >= windowMs) {
      db.prepare(`
        INSERT INTO oauth_rate_limits (bucket_key, window_started_at, request_count)
        VALUES (?, ?, 1)
        ON CONFLICT(bucket_key) DO UPDATE SET
          window_started_at = excluded.window_started_at,
          request_count = 1
      `).run(key, now);
    } else {
      db.prepare('UPDATE oauth_rate_limits SET request_count = ? WHERE bucket_key = ?')
        .run(count + 1, key);
    }
    return true;
  });
}

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > MAX_REQUEST_BODY_BYTES) return null;
  const text = await request.text();
  if (Buffer.byteLength(text, 'utf8') > MAX_REQUEST_BODY_BYTES) return null;
  try {
    const value: unknown = JSON.parse(text);
    return value && typeof value === 'object' && !Array.isArray(value)
      ? value as Record<string, unknown>
      : null;
  } catch {
    return null;
  }
}

async function readForm(request: Request): Promise<URLSearchParams | null> {
  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > MAX_REQUEST_BODY_BYTES) return null;
  const text = await request.text();
  if (Buffer.byteLength(text, 'utf8') > MAX_REQUEST_BODY_BYTES) return null;
  return new URLSearchParams(text);
}

function one(form: URLSearchParams, name: string): string | null {
  const values = form.getAll(name);
  return values.length === 1 ? values[0] : null;
}

function oneQuery(url: URL, name: string): string | null {
  const values = url.searchParams.getAll(name);
  return values.length === 1 ? values[0] : null;
}

export function oauthMetadataResponse(): Response {
  const oauth = config();
  if (!oauth) return oauthError('not_found', 'OAuth is not enabled.', 404);
  return jsonResponse({
    issuer: oauth.issuer,
    authorization_endpoint: `${oauth.issuer}/authorize`,
    token_endpoint: `${oauth.issuer}/token`,
    registration_endpoint: `${oauth.issuer}/register`,
    revocation_endpoint: `${oauth.issuer}/revoke`,
    response_types_supported: ['code'],
    response_modes_supported: ['query'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    token_endpoint_auth_methods_supported: ['none', 'client_secret_basic', 'client_secret_post'],
    revocation_endpoint_auth_methods_supported: ['none', 'client_secret_basic', 'client_secret_post'],
    code_challenge_methods_supported: ['S256'],
    scopes_supported: OAUTH_SCOPES,
  });
}

export function protectedResourceMetadataResponse(): Response {
  const oauth = config();
  if (!oauth) return oauthError('not_found', 'OAuth is not enabled.', 404);
  return jsonResponse({
    resource: oauth.resource,
    authorization_servers: [oauth.issuer],
    scopes_supported: OAUTH_SCOPES,
    bearer_methods_supported: ['header'],
    resource_name: 'PlateLog MCP',
  });
}

export async function registerOAuthClient(request: Request): Promise<Response> {
  if (!isOAuthEnabled()) return oauthError('not_found', 'OAuth is not enabled.', 404);
  if (
    !enforceRateLimit(request, 'register', 20, 60 * 60 * 1000) ||
    !enforceRateLimit(request, 'register', 100, 60 * 60 * 1000, true)
  ) {
    return oauthError('rate_limit_exceeded', 'Client registration rate limit exceeded.', 429);
  }
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    return oauthError('invalid_client_metadata', 'Expected application/json.');
  }
  const metadata = await readJson(request);
  if (!metadata) return oauthError('invalid_client_metadata', 'Expected a JSON object no larger than 32 KB.');

  const redirectUris = metadata.redirect_uris;
  if (
    !Array.isArray(redirectUris) ||
    redirectUris.length < 1 ||
    redirectUris.length > 20 ||
    !redirectUris.every((uri) => typeof uri === 'string' && validRedirectUri(uri))
  ) {
    return oauthError('invalid_redirect_uri', 'redirect_uris must contain HTTPS or loopback HTTP URLs.');
  }
  const tokenAuthMethod = metadata.token_endpoint_auth_method ?? 'client_secret_basic';
  if (
    (tokenAuthMethod !== 'none' &&
      tokenAuthMethod !== 'client_secret_basic' &&
      tokenAuthMethod !== 'client_secret_post') ||
    (metadata.response_types !== undefined &&
      (!Array.isArray(metadata.response_types) ||
        !metadata.response_types.includes('code') ||
        metadata.response_types.some((type) => type !== 'code'))) ||
    (metadata.grant_types !== undefined &&
      (!Array.isArray(metadata.grant_types) ||
        !metadata.grant_types.includes('authorization_code') ||
        metadata.grant_types.some((type) => type !== 'authorization_code' && type !== 'refresh_token')))
  ) {
    return oauthError('invalid_client_metadata', 'Unsupported client authentication or grant metadata.');
  }
  const clientSecret = tokenAuthMethod === 'none' ? undefined : randomToken();
  const clientName = typeof metadata.client_name === 'string'
    ? metadata.client_name.trim().slice(0, 128)
    : '';
  const client: OAuthClient = {
    client_id: crypto.randomUUID(),
    client_id_issued_at: Math.floor(Date.now() / 1000),
    ...(clientName ? { client_name: clientName } : {}),
    redirect_uris: redirectUris as string[],
    grant_types: ['authorization_code', 'refresh_token'],
    response_types: ['code'],
    token_endpoint_auth_method: tokenAuthMethod,
  };
  const db = getDb();
  const registered = withTransaction(db, () => {
    const registeredCount = Number(
      db.prepare('SELECT COUNT(*) AS count FROM oauth_clients').get()?.count ?? 0
    );
    if (registeredCount >= MAX_REGISTERED_CLIENTS) return false;
    db.prepare(
      'INSERT INTO oauth_clients (client_id, metadata_json, client_secret_hash, created_at) VALUES (?, ?, ?, ?)'
    ).run(
      client.client_id,
      JSON.stringify(client),
      clientSecret ? sha256(clientSecret) : null,
      new Date().toISOString()
    );
    return true;
  });
  if (!registered) {
    return oauthError(
      'temporarily_unavailable',
      'OAuth client registration limit reached.',
      503
    );
  }
  removeExpiredRecords();
  return jsonResponse({
    ...client,
    ...(clientSecret
      ? {
          client_secret: clientSecret,
          client_secret_expires_at: 0,
        }
      : {}),
  }, 201);
}

export async function authorizeOAuthClient(request: Request): Promise<Response> {
  if (!isOAuthEnabled()) return oauthError('not_found', 'OAuth is not enabled.', 404);
  const oauth = config();
  if (!oauth) return oauthError('server_error', 'OAuth issuer is not configured.', 500);
  if (!enforceRateLimit(request, 'authorize', 50, 60 * 60 * 1000)) {
    return htmlResponse('<h1>Too many authorization requests. Try again later.</h1>', 429);
  }

  if (request.method === 'GET') {
    const url = new URL(request.url);
    const clientId = oneQuery(url, 'client_id');
    const redirectUri = oneQuery(url, 'redirect_uri');
    const state = url.searchParams.has('state') ? oneQuery(url, 'state') : null;
    const challenge = oneQuery(url, 'code_challenge');
    const method = oneQuery(url, 'code_challenge_method');
    const resource = oneQuery(url, 'resource');
    const responseType = oneQuery(url, 'response_type');
    const scope = url.searchParams.has('scope') ? oneQuery(url, 'scope')?.trim() : '';
    const client = clientId ? clientById(clientId) : undefined;

    if (
      responseType !== 'code' ||
      (url.searchParams.has('state') && state === null) ||
      (url.searchParams.has('scope') && scope === undefined) ||
      !client ||
      !redirectUri ||
      !redirectUriMatches(redirectUri, client.redirect_uris) ||
      !challenge ||
      !/^[A-Za-z0-9_-]{43}$/.test(challenge) ||
      method !== 'S256' ||
      resource !== oauth.resource
    ) {
      return htmlResponse('<h1>Invalid OAuth authorization request.</h1>', 400);
    }
    if (scope && scope.split(/\s+/).some((item) => !OAUTH_SCOPES.includes(item))) {
      return htmlResponse('<h1>Unsupported OAuth scope.</h1>', 400);
    }

    const requestId = randomToken();
    const csrf = randomToken();
    const expiresAt = Date.now() + PENDING_AUTHORIZATION_TTL_MS;
    removeExpiredRecords();
    getDb().prepare(`
      INSERT INTO oauth_pending_authorizations
        (id, csrf_hash, client_id, redirect_uri, state, code_challenge, resource, scope, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(requestId, sha256(csrf), client.client_id, redirectUri, state, challenge, resource, scope, expiresAt);

    const clientName = escapeHtml(client.client_name || 'An MCP client');
    return htmlResponse(`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Authorize PlateLog MCP</title>
<style>body{font:16px system-ui,sans-serif;max-width:34rem;margin:10vh auto;padding:0 1rem;color:#172033}main{border:1px solid #ccd3df;border-radius:12px;padding:2rem}button{padding:.7rem 1rem;border:0;border-radius:6px;cursor:pointer}button[name=decision][value=approve]{background:#2563eb;color:#fff}form{display:flex;gap:.75rem;margin-top:1.5rem}</style>
<main><h1>Connect to PlateLog</h1><p><strong>${clientName}</strong> is requesting access to PlateLog MCP tools, which can read and modify your PlateLog data.</p><p>Only continue if you initiated this connection.</p>
<form method="post" action="/authorize"><input type="hidden" name="request_id" value="${requestId}"><input type="hidden" name="csrf" value="${csrf}"><button name="decision" value="deny">Deny</button><button name="decision" value="approve">Authorize</button></form></main></html>`);
  }

  if (request.method !== 'POST') {
    return oauthError('invalid_request', 'Only GET and POST are supported.', 405);
  }
  const form = await readForm(request);
  if (!form) return oauthError('invalid_request', 'Invalid form request.');
  const requestId = one(form, 'request_id');
  const csrf = one(form, 'csrf');
  const decision = one(form, 'decision');
  if (!requestId || !csrf || (decision !== 'approve' && decision !== 'deny')) {
    return oauthError('invalid_request', 'Authorization form is incomplete.');
  }

  const db = getDb();
  const result = withTransaction(db, () => {
    const pending = db.prepare(`
      SELECT id, csrf_hash, client_id, redirect_uri, state, code_challenge, resource, scope, expires_at
      FROM oauth_pending_authorizations WHERE id = ?
    `).get(requestId);
    if (
      !pending ||
      Number(pending.expires_at) <= Date.now() ||
      typeof pending.csrf_hash !== 'string' ||
      !safeEqual(pending.csrf_hash, sha256(csrf))
    ) return null;
    db.prepare('DELETE FROM oauth_pending_authorizations WHERE id = ?').run(requestId);
    if (decision === 'deny') {
      return {
        redirectUri: String(pending.redirect_uri),
        state: typeof pending.state === 'string' ? pending.state : null,
        error: 'access_denied',
      };
    }
    const code = randomToken();
    db.prepare(`
      INSERT INTO oauth_authorization_codes
        (code_hash, client_id, redirect_uri, code_challenge, resource, scope, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      sha256(code),
      String(pending.client_id),
      String(pending.redirect_uri),
      String(pending.code_challenge),
      String(pending.resource),
      String(pending.scope),
      Date.now() + AUTHORIZATION_CODE_TTL_MS
    );
    return {
      redirectUri: String(pending.redirect_uri),
      state: typeof pending.state === 'string' ? pending.state : null,
      code,
    };
  });
  if (!result) return oauthError('invalid_request', 'Authorization form expired or is invalid.', 400);
  const redirect = new URL(result.redirectUri);
  if (result.error) redirect.searchParams.set('error', result.error);
  if (result.code) redirect.searchParams.set('code', result.code);
  if (result.state !== null) redirect.searchParams.set('state', result.state);
  return Response.redirect(redirect, 303);
}

function issueTokens(
  clientId: string,
  resource: string,
  scope: string,
  familyId: string = crypto.randomUUID()
): {
  access_token: string;
  refresh_token: string;
  token_type: 'Bearer';
  expires_in: number;
  scope?: string;
} {
  const accessToken = randomToken();
  const refreshToken = randomToken();
  const db = getDb();
  db.prepare(`
    INSERT INTO oauth_tokens (token_hash, family_id, client_id, token_type, resource, scope, expires_at)
    VALUES (?, ?, ?, 'access', ?, ?, ?), (?, ?, ?, 'refresh', ?, ?, ?)
  `).run(
    sha256(accessToken),
    familyId,
    clientId,
    resource,
    scope,
    Date.now() + ACCESS_TOKEN_TTL_SECONDS * 1000,
    sha256(refreshToken),
    familyId,
    clientId,
    resource,
    scope,
    Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000
  );
  return {
    access_token: accessToken,
    refresh_token: refreshToken,
    token_type: 'Bearer',
    expires_in: ACCESS_TOKEN_TTL_SECONDS,
    ...(scope ? { scope } : {}),
  };
}

function basicClientCredentials(header: string): { clientId: string; clientSecret: string } | null {
  if (!header.toLowerCase().startsWith('basic ')) return null;
  const encoded = header.slice(6).trim();
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return null;
  const decoded = Buffer.from(encoded, 'base64').toString('utf8');
  if (
    Buffer.from(decoded, 'utf8').toString('base64').replace(/=+$/, '') !==
    encoded.replace(/=+$/, '')
  ) return null;
  const separator = decoded.indexOf(':');
  if (separator <= 0) return null;

  try {
    return {
      clientId: decodeURIComponent(decoded.slice(0, separator).replace(/\+/g, ' ')),
      clientSecret: decodeURIComponent(decoded.slice(separator + 1).replace(/\+/g, ' ')),
    };
  } catch {
    return null;
  }
}

function authenticateOAuthClient(request: Request, form: URLSearchParams): OAuthClient | null {
  const clientIds = form.getAll('client_id');
  const clientSecrets = form.getAll('client_secret');
  if (clientIds.length > 1 || clientSecrets.length > 1) return null;
  const formClientId = clientIds[0] ?? null;
  const formClientSecret = clientSecrets[0] ?? null;
  const authorization = request.headers.get('authorization');

  if (authorization) {
    const credentials = basicClientCredentials(authorization);
    const client = credentials ? clientById(credentials.clientId) : undefined;
    if (
      !credentials ||
      formClientSecret !== null ||
      (formClientId !== null && formClientId !== credentials.clientId) ||
      client?.token_endpoint_auth_method !== 'client_secret_basic' ||
      !client.client_secret_hash ||
      !safeEqual(sha256(credentials.clientSecret), client.client_secret_hash)
    ) return null;
    return client;
  }

  if (formClientSecret !== null) {
    const client = formClientId ? clientById(formClientId) : undefined;
    if (
      !client ||
      client.token_endpoint_auth_method !== 'client_secret_post' ||
      !client.client_secret_hash ||
      !safeEqual(sha256(formClientSecret), client.client_secret_hash)
    ) return null;
    return client;
  }

  if (!formClientId) return null;
  const client = clientById(formClientId);
  return client?.token_endpoint_auth_method === 'none' ? client : null;
}

export async function exchangeOAuthToken(request: Request): Promise<Response> {
  if (!isOAuthEnabled()) return oauthError('not_found', 'OAuth is not enabled.', 404);
  if (!enforceRateLimit(request, 'token', 50, 15 * 60 * 1000)) {
    return oauthError('rate_limit_exceeded', 'Token request rate limit exceeded.', 429);
  }
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/x-www-form-urlencoded')) {
    return oauthError('invalid_request', 'Expected application/x-www-form-urlencoded.');
  }
  const form = await readForm(request);
  if (!form) return oauthError('invalid_request', 'Token request is too large or malformed.');
  const grantType = one(form, 'grant_type');
  const client = authenticateOAuthClient(request, form);
  if (!client) {
    return oauthError('invalid_client', 'Unknown public OAuth client.', 401);
  }
  const oauth = config();
  if (!oauth) return oauthError('server_error', 'OAuth issuer is not configured.', 500);
  const db = getDb();
  removeExpiredRecords();

  if (grantType === 'authorization_code') {
    const code = one(form, 'code');
    const verifier = one(form, 'code_verifier');
    const redirectUri = one(form, 'redirect_uri');
    const resource = one(form, 'resource');
    if (!code || !verifier || !redirectUri || resource !== oauth.resource) {
      return oauthError('invalid_request', 'Authorization code exchange is incomplete.');
    }
    if (!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)) {
      return oauthError('invalid_grant', 'Invalid PKCE code verifier.');
    }
    const row = db.prepare(`
      SELECT client_id, redirect_uri, code_challenge, resource, scope, expires_at
      FROM oauth_authorization_codes WHERE code_hash = ?
    `).get(sha256(code));
    if (
      !row ||
      row.client_id !== client.client_id ||
      row.redirect_uri !== redirectUri ||
      row.resource !== resource ||
      Number(row.expires_at) <= Date.now() ||
      typeof row.code_challenge !== 'string' ||
      !safeEqual(row.code_challenge, sha256(verifier))
    ) {
      return oauthError('invalid_grant', 'Authorization code, redirect URI, or PKCE verifier is invalid.');
    }
    const tokens = withTransaction(db, () => {
      const deleted = db.prepare(
        'DELETE FROM oauth_authorization_codes WHERE code_hash = ? AND client_id = ?'
      ).run(sha256(code), client.client_id);
      if (Number(deleted.changes) !== 1) return null;
      return issueTokens(client.client_id, resource, String(row.scope));
    });
    return tokens
      ? jsonResponse(tokens)
      : oauthError('invalid_grant', 'Authorization code was already used.');
  }

  if (grantType === 'refresh_token') {
    const refreshToken = one(form, 'refresh_token');
    const resource = one(form, 'resource');
    const requestedScope = one(form, 'scope');
    if (!refreshToken || resource !== oauth.resource) {
      return oauthError('invalid_request', 'Refresh token request is incomplete.');
    }
    const tokenHash = sha256(refreshToken);
    const row = db.prepare(`
      SELECT family_id, client_id, resource, scope, expires_at, status
      FROM oauth_tokens WHERE token_hash = ? AND token_type = 'refresh'
    `).get(tokenHash);
    if (!row || row.client_id !== client.client_id || row.resource !== resource) {
      return oauthError('invalid_grant', 'Refresh token is invalid or expired.');
    }
    if (row.status === 'revoked') {
      withTransaction(db, () => {
        db.prepare('DELETE FROM oauth_tokens WHERE family_id = ? AND client_id = ?')
          .run(String(row.family_id), client.client_id);
      });
      return oauthError('invalid_grant', 'Refresh token reuse revoked this token family.');
    }
    if (Number(row.expires_at) <= Date.now()) {
      return oauthError('invalid_grant', 'Refresh token is invalid or expired.');
    }
    const scope = String(row.scope);
    if (requestedScope && requestedScope !== scope) {
      return oauthError('invalid_scope', 'Requested scope exceeds the original grant.');
    }
    const tokens = withTransaction(db, () => {
      const deleted = db.prepare(
        "UPDATE oauth_tokens SET status = 'revoked' WHERE token_hash = ? AND token_type = 'refresh' AND status = 'active'"
      ).run(tokenHash);
      if (Number(deleted.changes) !== 1) {
        db.prepare('DELETE FROM oauth_tokens WHERE family_id = ? AND client_id = ?')
          .run(String(row.family_id), client.client_id);
        return null;
      }
      return issueTokens(client.client_id, resource, scope, String(row.family_id));
    });
    return tokens
      ? jsonResponse(tokens)
      : oauthError('invalid_grant', 'Refresh token was already used.');
  }
  return oauthError('unsupported_grant_type', 'Supported grants: authorization_code and refresh_token.');
}

export async function revokeOAuthToken(request: Request): Promise<Response> {
  if (!isOAuthEnabled()) return oauthError('not_found', 'OAuth is not enabled.', 404);
  if (!enforceRateLimit(request, 'revoke', 50, 15 * 60 * 1000)) {
    return oauthError('rate_limit_exceeded', 'Token revocation rate limit exceeded.', 429);
  }
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/x-www-form-urlencoded')) {
    return oauthError('invalid_request', 'Expected application/x-www-form-urlencoded.');
  }
  const form = await readForm(request);
  if (!form) return oauthError('invalid_request', 'Revocation request is too large or malformed.');
  const token = one(form, 'token');
  const client = authenticateOAuthClient(request, form);
  if (!client || !token) {
    return oauthError('invalid_client', 'Unknown public OAuth client.', 401);
  }
  const db = getDb();
  const row = db.prepare(
    'SELECT family_id FROM oauth_tokens WHERE token_hash = ? AND client_id = ?'
  ).get(sha256(token), client.client_id);
  if (row && typeof row.family_id === 'string') {
    db.prepare('DELETE FROM oauth_tokens WHERE family_id = ? AND client_id = ?')
      .run(row.family_id, client.client_id);
  }
  return jsonResponse({});
}

export function verifyOAuthAccessToken(token: string): boolean {
  const oauth = config();
  if (!oauth) return false;
  const row = getDb().prepare(`
    SELECT resource, expires_at FROM oauth_tokens
    WHERE token_hash = ? AND token_type = 'access' AND status = 'active'
  `).get(sha256(token));
  return Boolean(
    row &&
    row.resource === oauth.resource &&
    Number(row.expires_at) > Date.now()
  );
}

export function protectedResourceUrl(): string | null {
  const oauth = config();
  return oauth
    ? `${oauth.issuer}/.well-known/oauth-protected-resource/api/mcp`
    : null;
}
