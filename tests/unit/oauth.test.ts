import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  authorizeOAuthClient,
  exchangeOAuthToken,
  oauthMetadataResponse,
  registerOAuthClient,
  verifyOAuthAccessToken,
} from '../../src/lib/oauth';

const testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'platelog-oauth-test-'));
const issuer = 'https://platelog.example.test';
const resource = `${issuer}/api/mcp`;

beforeAll(async () => {
  process.env.GYM_DB_PATH = path.join(testDir, 'gym.db');
  process.env.GYM_BACKUP_DIR = path.join(testDir, 'backups');
  process.env.PLATELOG_OAUTH_ISSUER = issuer;
  const db = await import('../../src/lib/db');
  db.getDb();
});

afterAll(() => {
  if (globalThis.__gymDb) {
    globalThis.__gymDb.close();
    globalThis.__gymDb = undefined;
  }
  fs.rmSync(testDir, { recursive: true, force: true });
});

describe('MCP OAuth', () => {
  it('does not derive an OAuth issuer when the setting is absent', async () => {
    const previousIssuer = process.env.PLATELOG_OAUTH_ISSUER;
    try {
      delete process.env.PLATELOG_OAUTH_ISSUER;
      expect(oauthMetadataResponse().status).toBe(404);
    } finally {
      if (previousIssuer === undefined) delete process.env.PLATELOG_OAUTH_ISSUER;
      else process.env.PLATELOG_OAUTH_ISSUER = previousIssuer;
    }
  });

  it('issues a client secret for confidential DCR clients and validates it', async () => {
    const registration = await registerOAuthClient(new Request(`${issuer}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_name: 'Gemini confidential test',
        redirect_uris: ['https://gemini.example/callback'],
      }),
    }));
    expect(registration.status).toBe(201);
    const client = await registration.json() as {
      client_id: string;
      client_secret: string;
      client_secret_expires_at: number;
    };
    expect(client.client_id).toBeTruthy();
    expect(client.client_secret).toBeTruthy();
    expect(client.client_secret_expires_at).toBe(0);

    const verifier = crypto.randomBytes(32).toString('base64url');
    const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
    const authorizationUrl = new URL(`${issuer}/authorize`);
    authorizationUrl.search = new URLSearchParams({
      response_type: 'code',
      client_id: client.client_id,
      redirect_uri: 'https://gemini.example/callback',
      code_challenge: challenge,
      code_challenge_method: 'S256',
      resource,
    }).toString();
    const consent = await authorizeOAuthClient(new Request(authorizationUrl));
    const html = await consent.text();
    expect(consent.headers.get('content-security-policy')).toContain(
      'https://oauth-redirect.googleusercontent.com'
    );
    const requestId = html.match(/name="request_id" value="([^"]+)"/)?.[1];
    const csrf = html.match(/name="csrf" value="([^"]+)"/)?.[1];
    const approval = await authorizeOAuthClient(new Request(`${issuer}/authorize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        request_id: requestId!,
        csrf: csrf!,
        decision: 'approve',
      }),
    }));
    const code = new URL(approval.headers.get('location')!).searchParams.get('code')!;
    const exchange = (secret: string) => exchangeOAuthToken(new Request(`${issuer}/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${client.client_id}:${secret}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        code_verifier: verifier,
        redirect_uri: 'https://gemini.example/callback',
        resource,
      }),
    }));
    expect((await exchange('wrong-secret')).status).toBe(401);
    const tokenResponse = await exchange(client.client_secret);
    expect(tokenResponse.status).toBe(200);
    const tokens = await tokenResponse.json() as { access_token: string };
    expect(verifyOAuthAccessToken(tokens.access_token)).toBe(true);
  });

  it('requires PKCE, consumes codes once, rotates refresh tokens, and verifies access tokens', async () => {
    const registration = await registerOAuthClient(new Request(`${issuer}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_name: 'Gemini test',
        redirect_uris: ['http://127.0.0.1/callback'],
        token_endpoint_auth_method: 'none',
      }),
    }));
    expect(registration.status).toBe(201);
    const client = await registration.json() as { client_id: string };

    const verifier = crypto.randomBytes(32).toString('base64url');
    const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
    const authorizationUrl = new URL(`${issuer}/authorize`);
    authorizationUrl.search = new URLSearchParams({
      response_type: 'code',
      client_id: client.client_id,
      redirect_uri: 'http://127.0.0.1:49152/callback',
      state: 'test-state',
      code_challenge: challenge,
      code_challenge_method: 'S256',
      resource,
      scope: 'mcp:tools',
    }).toString();
    const consent = await authorizeOAuthClient(new Request(authorizationUrl));
    expect(consent.status).toBe(200);
    const html = await consent.text();
    const requestId = html.match(/name="request_id" value="([^"]+)"/)?.[1];
    const csrf = html.match(/name="csrf" value="([^"]+)"/)?.[1];
    expect(requestId).toBeTruthy();
    expect(csrf).toBeTruthy();

    const approval = await authorizeOAuthClient(new Request(`${issuer}/authorize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        request_id: requestId!,
        csrf: csrf!,
        decision: 'approve',
      }),
    }));
    expect(approval.status).toBe(303);
    const redirect = new URL(approval.headers.get('location')!);
    expect(redirect.searchParams.get('state')).toBe('test-state');
    const code = redirect.searchParams.get('code')!;

    const exchange = (codeVerifier: string) => exchangeOAuthToken(new Request(`${issuer}/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        code_verifier: codeVerifier,
        client_id: client.client_id,
        redirect_uri: 'http://127.0.0.1:49152/callback',
        resource,
      }),
    }));
    const failedExchange = await exchange(crypto.randomBytes(32).toString('base64url'));
    expect(failedExchange.status).toBe(400);

    const tokenResponse = await exchange(verifier);
    expect(tokenResponse.status).toBe(200);
    const tokens = await tokenResponse.json() as {
      access_token: string;
      refresh_token: string;
      scope: string;
    };
    expect(tokens.scope).toBe('mcp:tools');
    expect(verifyOAuthAccessToken(tokens.access_token)).toBe(true);

    const replay = await exchange(verifier);
    expect(replay.status).toBe(400);

    const refresh = await exchangeOAuthToken(new Request(`${issuer}/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: tokens.refresh_token,
        client_id: client.client_id,
        resource,
      }),
    }));
    expect(refresh.status).toBe(200);
    const refreshedTokens = await refresh.json() as { access_token: string; refresh_token: string };
    expect(verifyOAuthAccessToken(refreshedTokens.access_token)).toBe(true);

    const reusedRefreshToken = await exchangeOAuthToken(new Request(`${issuer}/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: tokens.refresh_token,
        client_id: client.client_id,
        resource,
      }),
    }));
    expect(reusedRefreshToken.status).toBe(400);
    expect(verifyOAuthAccessToken(refreshedTokens.access_token)).toBe(false);
  });
});
