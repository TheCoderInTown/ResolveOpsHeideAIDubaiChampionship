import { getDb } from "./db";

export function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function dailyCap() {
  return Number(process.env.AI_DAILY_REQUEST_CAP || 200);
}

export function currentUsage() {
  const row = getDb().prepare(`SELECT requests FROM usage_counters WHERE day = ?`).get(todayKey()) as
    | { requests: number }
    | undefined;
  return Number(row?.requests || 0);
}

export function assertUsageAvailable() {
  if (currentUsage() >= dailyCap()) {
    throw new Error(`Daily AI request cap of ${dailyCap()} has been reached.`);
  }
}

export function recordUsage() {
  const db = getDb();
  const day = todayKey();
  const existing = db.prepare(`SELECT requests FROM usage_counters WHERE day = ?`).get(day) as { requests: number } | undefined;
  if (existing) {
    db.prepare(`UPDATE usage_counters SET requests = requests + 1 WHERE day = ?`).run(day);
  } else {
    db.prepare(`INSERT INTO usage_counters (day, requests) VALUES (?, 1)`).run(day);
  }
}
