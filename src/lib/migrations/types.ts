import type { SqliteDatabase } from '../db';

export interface Migration {
  id: string;
  description: string;
  up: (db: SqliteDatabase) => void;
}