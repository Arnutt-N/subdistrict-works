import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import type postgres from 'postgres';
import { createPgClient } from './client';
import * as schema from './schema';

/**
 * DB — PostgreSQL connection singleton (postgres-js, pure JS, no native build)
 *
 * - lazy-init: สร้าง pool เมื่อเรียกครั้งแรกเท่านั้น (avoid build-time connect)
 * - การสร้าง client (resolve URL + option + redact error) อยู่ใน client.ts ที่เดียว
 */

let dbInstance: PostgresJsDatabase<typeof schema> | null = null;
let pgClient: postgres.Sql | null = null;

// § dev HMR สร้าง module ใหม่ทุกครั้ง — cache pool บน globalThis กัน pool รั่วใน `next dev`
const globalForDb = globalThis as unknown as {
  __swDb?: { sql: postgres.Sql; db: PostgresJsDatabase<typeof schema> };
};

export async function getDb(): Promise<PostgresJsDatabase<typeof schema>> {
  if (dbInstance) return dbInstance;

  if (process.env.NODE_ENV !== 'production' && globalForDb.__swDb) {
    pgClient = globalForDb.__swDb.sql;
    dbInstance = globalForDb.__swDb.db;
    return dbInstance;
  }

  pgClient = createPgClient();
  dbInstance = drizzle(pgClient, { schema });
  if (process.env.NODE_ENV !== 'production') globalForDb.__swDb = { sql: pgClient, db: dbInstance };

  return dbInstance;
}

/**
 * ปิด connection pool (ใช้ใน script/telemetry เท่านั้น — Next.js route ไม่ควรเรียก)
 */
export async function closeDb(): Promise<void> {
  if (pgClient) {
    await pgClient.end();
    pgClient = null;
    dbInstance = null;
    delete globalForDb.__swDb;
  }
}

export { schema };
export type Db = PostgresJsDatabase<typeof schema>;
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
export type DbOrTx = Db | Tx;
export type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
