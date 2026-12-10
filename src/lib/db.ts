import { randomBytes } from "crypto";
import { Pool } from "pg";

export interface PasteRecord {
  id: string;
  content: string;
  created_at: Date;
  expires_at: Date | null;
  max_views: number | null;
  view_count: number;
}

export interface PasteView {
  id: string;
  content: string;
  remaining_views: number | null;
  expires_at: string | null;
  created_at: string;
}

export interface CreatePasteInput {
  content: string;
  ttlSeconds?: number | null;
  maxViews?: number | null;
}

const globalForDb = globalThis as unknown as {
  pgPool?: Pool;
  pgInitPromise?: Promise<void>;
  memoryPastes?: Map<string, PasteRecord>;
};

function generateId(length = 8): string {
  return randomBytes(Math.ceil((length * 3) / 4))
    .toString("base64url")
    .slice(0, length);
}

function getPool(): Pool | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;

  if (!globalForDb.pgPool) {
    const isLocal = url.includes("localhost") || url.includes("127.0.0.1");
    globalForDb.pgPool = new Pool({
      connectionString: url,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    });
  }
  return globalForDb.pgPool;
}

async function ensureSchema(pool: Pool): Promise<void> {
  if (!globalForDb.pgInitPromise) {
    globalForDb.pgInitPromise = pool
      .query(
        `
        CREATE TABLE IF NOT EXISTS pastes (
          id VARCHAR(16) PRIMARY KEY,
          content TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          expires_at TIMESTAMPTZ,
          max_views INTEGER,
          view_count INTEGER NOT NULL DEFAULT 0
        );
        CREATE INDEX IF NOT EXISTS idx_pastes_expires_at ON pastes (expires_at);
      `
      )
      .then(() => undefined);
  }
  return globalForDb.pgInitPromise;
}

function getMemoryStore(): Map<string, PasteRecord> {
  if (!globalForDb.memoryPastes) {
    globalForDb.memoryPastes = new Map<string, PasteRecord>();
  }
  return globalForDb.memoryPastes;
}

export async function checkHealth(): Promise<boolean> {
  const pool = getPool();
  if (!pool) {
    if (process.env.VERCEL) {
      throw new Error("DATABASE_URL is not configured");
    }
    return true;
  }
  await ensureSchema(pool);
  await pool.query("SELECT 1");
  return true;
}

export async function createPaste(input: CreatePasteInput): Promise<PasteRecord> {
  const id = generateId(8);
  const now = new Date();
  const expiresAt =
    input.ttlSeconds && input.ttlSeconds > 0
      ? new Date(now.getTime() + input.ttlSeconds * 1000)
      : null;
  const maxViews =
    input.maxViews && input.maxViews > 0 ? input.maxViews : null;

  const pool = getPool();
  if (pool) {
    await ensureSchema(pool);
    const result = await pool.query<PasteRecord>(
      `
      INSERT INTO pastes (id, content, created_at, expires_at, max_views, view_count)
      VALUES ($1, $2, $3, $4, $5, 0)
      RETURNING id, content, created_at, expires_at, max_views, view_count
      `,
      [id, input.content, now, expiresAt, maxViews]
    );
    return result.rows[0];
  }

  const record: PasteRecord = {
    id,
    content: input.content,
    created_at: now,
    expires_at: expiresAt,
    max_views: maxViews,
    view_count: 0,
  };
  getMemoryStore().set(id, record);
  return record;
}

export async function consumePaste(id: string): Promise<PasteView | null> {
  const pool = getPool();
  if (pool) {
    await ensureSchema(pool);
    const result = await pool.query<PasteRecord>(
      `
      UPDATE pastes
      SET view_count = view_count + 1
      WHERE id = $1
        AND (expires_at IS NULL OR expires_at > NOW())
        AND (max_views IS NULL OR view_count < max_views)
      RETURNING id, content, created_at, expires_at, max_views, view_count
      `,
      [id]
    );
    if (result.rowCount === 0) {
      return null;
    }
    const row = result.rows[0];
    return {
      id: row.id,
      content: row.content,
      remaining_views:
        row.max_views !== null ? Math.max(0, row.max_views - row.view_count) : null,
      expires_at: row.expires_at ? new Date(row.expires_at).toISOString() : null,
      created_at: new Date(row.created_at).toISOString(),
    };
  }

  const store = getMemoryStore();
  const record = store.get(id);
  if (!record) return null;

  const now = new Date();
  if (record.expires_at && record.expires_at <= now) {
    store.delete(id);
    return null;
  }
  if (record.max_views !== null && record.view_count >= record.max_views) {
    store.delete(id);
    return null;
  }

  record.view_count += 1;
  return {
    id: record.id,
    content: record.content,
    remaining_views:
      record.max_views !== null
        ? Math.max(0, record.max_views - record.view_count)
        : null,
    expires_at: record.expires_at ? record.expires_at.toISOString() : null,
    created_at: record.created_at.toISOString(),
  };
}
