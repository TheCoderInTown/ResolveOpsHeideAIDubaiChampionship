import { getDb } from "./db";

export function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function limit(value: string | undefined, fallback: number) {
  const parsed = Number(value);
  return value?.trim() && Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export const dailyCap = () => limit(process.env.AI_DAILY_REQUEST_CAP, 200);
export const sessionCap = () => limit(process.env.AI_SESSION_REQUEST_CAP, 30);

export function currentUsage() {
  const row = getDb().prepare(`SELECT requests FROM usage_counters WHERE day = ?`).get(todayKey()) as { requests: number } | undefined;
  return Number(row?.requests || 0);
}

export function sessionUsage(sessionId: string) {
  const row = getDb().prepare(`SELECT requests FROM session_usage WHERE session_id = ?`).get(sessionId) as { requests: number } | undefined;
  return Number(row?.requests || 0);
}

/** Counts one model request before it is sent, or throws if a limit has been reached. */
export function claimModelRequest(sessionId: string) {
  if (currentUsage() >= dailyCap()) throw new Error(`the daily limit of ${dailyCap()} AI requests has been reached`);
  if (sessionUsage(sessionId) >= sessionCap()) throw new Error(`this sandbox has used its ${sessionCap()} AI requests`);
  const db = getDb();
  db.prepare(`INSERT INTO usage_counters (day, requests) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET requests = requests + 1`).run(todayKey());
  db.prepare(`INSERT INTO session_usage (session_id, requests) VALUES (?, 1) ON CONFLICT(session_id) DO UPDATE SET requests = requests + 1`).run(sessionId);
}
