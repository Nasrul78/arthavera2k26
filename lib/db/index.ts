import "server-only";

import { neon, neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle as drizzleHttp, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { drizzle as drizzlePool, type NeonDatabase } from "drizzle-orm/neon-serverless";
import ws from "ws";
import * as schema from "./schema";

if (typeof WebSocket === "undefined") {
  neonConfig.webSocketConstructor = ws;
}

function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL environment variable is not configured.");
  }
  return url;
}

let cachedHttpDb: NeonHttpDatabase<typeof schema> | null = null;

/** Fast serverless HTTP Drizzle client for standard single-roundtrip reads/writes. */
export function getDb(): NeonHttpDatabase<typeof schema> {
  if (!cachedHttpDb) {
    const sql = neon(getDatabaseUrl());
    cachedHttpDb = drizzleHttp(sql, { schema });
  }
  return cachedHttpDb;
}

export type DbTransaction = Parameters<
  Parameters<NeonDatabase<typeof schema>["transaction"]>[0]
>[0];

/** Execute multi-statement ACID transactions over a short-lived Neon WebSocket pool. */
export async function withDbTransaction<T>(
  fn: (tx: DbTransaction) => Promise<T>,
): Promise<T> {
  const pool = new Pool({ connectionString: getDatabaseUrl(), max: 1 });
  try {
    const poolDb = drizzlePool(pool, { schema });
    return await poolDb.transaction(fn);
  } finally {
    await pool.end();
  }
}

export * from "./schema";
