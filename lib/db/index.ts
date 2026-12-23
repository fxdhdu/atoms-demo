import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { DDL } from "./ddl";
import * as schema from "./schema";

export type AppDb = LibSQLDatabase<typeof schema>;
export type AppTx = Parameters<Parameters<AppDb["transaction"]>[0]>[0];

interface DbBundle {
  client: Client;
  db: AppDb;
  ready: Promise<void>;
}

const g = globalThis as unknown as { __atomsDb?: DbBundle };

function resolveUrl(): string {
  const raw = (process.env.DATABASE_PATH || "./data/atoms.db").trim();
  if (/^(file:|libsql:|https?:)/.test(raw)) return raw;
  return `file:${raw}`;
}

function createBundle(): DbBundle {
  const url = resolveUrl();
  if (url.startsWith("file:")) {
    const filePath = url.slice("file:".length).split("?")[0]!;
    mkdirSync(path.dirname(path.resolve(filePath)), { recursive: true });
  }
  const client = createClient({ url });
  const db = drizzle(client, { schema });
  const ready = initialize(client);
  return { client, db, ready };
}

async function initialize(client: Client): Promise<void> {
  try {
    await client.execute("PRAGMA journal_mode=WAL");
  } catch {
    // Non-fatal: remote libsql endpoints may reject PRAGMA.
  }
  for (const stmt of DDL) {
    await client.execute(stmt);
  }
}

/** Await initialization and return the typed drizzle instance. */
export async function database(): Promise<AppDb> {
  if (!g.__atomsDb) g.__atomsDb = createBundle();
  await g.__atomsDb.ready;
  return g.__atomsDb.db;
}

export async function getClient(): Promise<Client> {
  if (!g.__atomsDb) g.__atomsDb = createBundle();
  await g.__atomsDb.ready;
  return g.__atomsDb.client;
}

/**
 * Serialize write transactions inside this process. The libsql local client
 * runs over one SQLite connection; overlapping BEGIN blocks from concurrent
 * route handlers would otherwise fail. Single-container deployment keeps this
 * lock authoritative.
 */
const lockG = globalThis as unknown as { __atomsWriteQueue?: Promise<unknown> };

export function serialize<T>(fn: () => Promise<T>): Promise<T> {
  const prev = lockG.__atomsWriteQueue ?? Promise.resolve();
  const next = prev.then(fn, fn);
  lockG.__atomsWriteQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

export async function withTx<T>(fn: (tx: AppTx) => Promise<T>): Promise<T> {
  const db = await database();
  return serialize(() => db.transaction(async (tx) => fn(tx)));
}

export { schema };
