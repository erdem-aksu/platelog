import type { Migration } from './types';

export const oauthMigration: Migration = {
  id: '20261206_001_oauth',
  description: 'Add persistent OAuth client, authorization, token, and rate-limit storage',
  up(db) {
    db.exec(`
      CREATE TABLE oauth_clients (
        client_id TEXT PRIMARY KEY,
        metadata_json TEXT NOT NULL,
        client_secret_hash TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE oauth_pending_authorizations (
        id TEXT PRIMARY KEY,
        csrf_hash TEXT NOT NULL,
        client_id TEXT NOT NULL REFERENCES oauth_clients(client_id) ON DELETE CASCADE,
        redirect_uri TEXT NOT NULL,
        state TEXT,
        code_challenge TEXT NOT NULL,
        resource TEXT NOT NULL,
        scope TEXT NOT NULL DEFAULT '',
        expires_at INTEGER NOT NULL
      );

      CREATE INDEX idx_oauth_pending_expires ON oauth_pending_authorizations(expires_at);

      CREATE TABLE oauth_authorization_codes (
        code_hash TEXT PRIMARY KEY,
        client_id TEXT NOT NULL REFERENCES oauth_clients(client_id) ON DELETE CASCADE,
        redirect_uri TEXT NOT NULL,
        code_challenge TEXT NOT NULL,
        resource TEXT NOT NULL,
        scope TEXT NOT NULL DEFAULT '',
        expires_at INTEGER NOT NULL
      );

      CREATE INDEX idx_oauth_codes_expires ON oauth_authorization_codes(expires_at);

      CREATE TABLE oauth_tokens (
        token_hash TEXT PRIMARY KEY,
        family_id TEXT NOT NULL,
        client_id TEXT NOT NULL REFERENCES oauth_clients(client_id) ON DELETE CASCADE,
        token_type TEXT NOT NULL CHECK (token_type IN ('access', 'refresh')),
        resource TEXT NOT NULL,
        scope TEXT NOT NULL DEFAULT '',
        expires_at INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked'))
      );

      CREATE INDEX idx_oauth_tokens_family ON oauth_tokens(family_id);
      CREATE INDEX idx_oauth_tokens_expires ON oauth_tokens(expires_at);

      CREATE TABLE oauth_rate_limits (
        bucket_key TEXT PRIMARY KEY,
        window_started_at INTEGER NOT NULL,
        request_count INTEGER NOT NULL
      );
    `);
  },
};
