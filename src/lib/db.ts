import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

let db: DatabaseSync | null = null;

function dbPath() {
  const configured = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "resolve-ops.db");
  return path.isAbsolute(configured) ? configured : path.join(process.cwd(), configured);
}

export function getDb() {
  if (db) return db;
  const file = dbPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;");
  migrate(db);
  return db;
}

/** All or nothing. The work must be synchronous. */
export function transaction<T>(work: () => T): T {
  const database = getDb();
  database.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    database.exec("COMMIT");
    return result;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

export function resetDbFile() {
  if (db) {
    db.close();
    db = null;
  }
  const file = dbPath();
  for (const suffix of ["", "-wal", "-shm"]) {
    const candidate = file + suffix;
    if (fs.existsSync(candidate)) fs.unlinkSync(candidate);
  }
}

function migrate(database: DatabaseSync) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      role TEXT NOT NULL,
      label TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS shipments (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      reference TEXT NOT NULL,
      origin TEXT NOT NULL,
      destination TEXT NOT NULL,
      corridor TEXT NOT NULL,
      mode TEXT NOT NULL,
      commodity TEXT NOT NULL,
      hs_code TEXT NOT NULL,
      carrier TEXT NOT NULL,
      vessel_or_flight TEXT NOT NULL,
      status TEXT NOT NULL,
      eta TEXT NOT NULL,
      current_port TEXT NOT NULL,
      planned_discharge TEXT NOT NULL,
      value_usd INTEGER NOT NULL,
      affected INTEGER NOT NULL,
      simulated INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS milestones (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      shipment_id TEXT NOT NULL,
      label TEXT NOT NULL,
      location TEXT NOT NULL,
      planned_at TEXT NOT NULL,
      actual_at TEXT,
      state TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      shipment_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      discharge_port TEXT NOT NULL,
      consignee TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS route_options (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      shipment_id TEXT NOT NULL,
      name TEXT NOT NULL,
      path TEXT NOT NULL,
      discharge_port TEXT NOT NULL,
      cost_usd INTEGER NOT NULL,
      eta_days INTEGER NOT NULL,
      risk TEXT NOT NULL,
      paused INTEGER NOT NULL,
      pause_reason TEXT,
      feasible INTEGER NOT NULL,
      reject_reason TEXT,
      source TEXT NOT NULL,
      source_date TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS disruptions (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      affected_ports TEXT NOT NULL,
      source TEXT NOT NULL,
      source_date TEXT NOT NULL,
      active INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS drafts (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      shipment_id TEXT NOT NULL,
      audience TEXT NOT NULL,
      subject TEXT NOT NULL,
      body TEXT NOT NULL,
      status TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS outbox (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      draft_id TEXT NOT NULL,
      queued_at TEXT NOT NULL,
      simulated INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS agent_runs (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      status TEXT NOT NULL,
      mode TEXT NOT NULL,
      started_at TEXT NOT NULL,
      finished_at TEXT,
      summary TEXT
    );
    CREATE TABLE IF NOT EXISTS agent_events (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      run_id TEXT NOT NULL,
      step INTEGER NOT NULL,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      detail TEXT NOT NULL,
      evidence TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS recommendations (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      shipment_id TEXT NOT NULL,
      route_id TEXT NOT NULL,
      reason TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS audit_events (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      actor TEXT NOT NULL,
      action TEXT NOT NULL,
      detail TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS usage_counters (
      day TEXT PRIMARY KEY,
      requests INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS session_usage (
      session_id TEXT PRIMARY KEY,
      requests INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS login_failures (
      address TEXT NOT NULL,
      failed_at TEXT NOT NULL
    );
  `);
  // Databases created before 1.0.0 do not have this column.
  const columns = database.prepare("PRAGMA table_info(recommendations)").all() as Array<{ name: string }>;
  if (!columns.some((column) => column.name === "explanation")) {
    database.exec("ALTER TABLE recommendations ADD COLUMN explanation TEXT");
  }
}
