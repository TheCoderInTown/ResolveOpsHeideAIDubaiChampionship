import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "./db";
import { BASE_PATH } from "./paths";
import { createSession, deleteSession } from "./seed";

export const COOKIE = "resolve_session";
export const SESSION_DAYS = 7;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;

/** Values that have been published in this repository or its guides. */
const REFUSED_PASSWORDS = new Set(["", "replace-me", "resolve-demo", "judge-demo"]);

const FAILURE_LIMIT = 10;
const FAILURE_WINDOW_MS = 15 * 60 * 1000;

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.COOKIE_SECURE === "true",
    path: BASE_PATH || "/",
    maxAge: SESSION_MS / 1000,
  };
}

export function isSessionActive(sessionId: string, now = Date.now()) {
  // Short IDs were issued before version 1.0.0 and are no longer accepted.
  if (!/^ses_[0-9a-f-]{36}$/.test(sessionId)) return false;
  const row = getDb().prepare(`SELECT created_at FROM sessions WHERE id = ?`).get(sessionId) as { created_at: string } | undefined;
  return Boolean(row) && now - Date.parse(row!.created_at) < SESSION_MS;
}

export async function requireSession() {
  const value = (await cookies()).get(COOKIE)?.value;
  return value && isSessionActive(value) ? value : null;
}

export function removeExpiredSessions(now = Date.now()) {
  const cutoff = new Date(now - SESSION_MS).toISOString();
  const rows = getDb().prepare(`SELECT id FROM sessions WHERE created_at < ?`).all(cutoff) as Array<{ id: string }>;
  for (const row of rows) deleteSession(row.id);
  return rows.length;
}

function matches(given: string, expected: string | undefined) {
  const wanted = (expected || "").trim();
  if (REFUSED_PASSWORDS.has(wanted)) return false;
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(given), hash(wanted));
}

export function passwordsConfigured() {
  return ![process.env.DEMO_PASSWORD, process.env.JUDGE_PASSWORD].some((value) => REFUSED_PASSWORDS.has((value || "").trim()));
}

export function login(username: string, password: string) {
  const name = username.trim();
  if (!name || name.length > 40) return null;
  if (name === (process.env.DEMO_USER || "heidi") && matches(password, process.env.DEMO_PASSWORD)) {
    return createSession("demo", "Heidi demo");
  }
  if (name.startsWith(process.env.JUDGE_USER_PREFIX || "judge") && matches(password, process.env.JUDGE_PASSWORD)) {
    return createSession("judge", name);
  }
  return null;
}

/** nginx appends the real client to X-Forwarded-For, so only the last entry can be trusted. */
export function clientAddress(headers: Headers) {
  const forwarded = headers.get("x-forwarded-for")?.split(",").pop()?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "direct";
}

export function isLoginBlocked(address: string, now = Date.now()) {
  const since = new Date(now - FAILURE_WINDOW_MS).toISOString();
  const row = getDb().prepare(`SELECT COUNT(*) AS total FROM login_failures WHERE address = ? AND failed_at >= ?`).get(address, since) as { total: number };
  return Number(row.total) >= FAILURE_LIMIT;
}

export function recordLoginFailure(address: string, now = Date.now()) {
  const db = getDb();
  db.prepare(`DELETE FROM login_failures WHERE failed_at < ?`).run(new Date(now - FAILURE_WINDOW_MS).toISOString());
  db.prepare(`INSERT INTO login_failures (address, failed_at) VALUES (?, ?)`).run(address, new Date(now).toISOString());
}

export function clearLoginFailures(address: string) {
  getDb().prepare(`DELETE FROM login_failures WHERE address = ?`).run(address);
}
