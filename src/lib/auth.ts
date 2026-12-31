import { cookies } from "next/headers";
import { getDb } from "./db";
import { createSession } from "./seed";

const COOKIE = "resolve_session";

export async function getSessionId() {
  const store = await cookies();
  return store.get(COOKIE)?.value || null;
}

export async function requireSession() {
  const existing = await getSessionId();
  if (existing) {
    const row = getDb().prepare(`SELECT id FROM sessions WHERE id = ?`).get(existing);
    if (row) return existing;
  }
  return null;
}

export function login(username: string, password: string) {
  const demoUser = process.env.DEMO_USER || "heidi";
  const demoPassword = process.env.DEMO_PASSWORD || "resolve-demo";
  const judgePassword = process.env.JUDGE_PASSWORD || "judge-demo";
  if (username === demoUser && password === demoPassword) {
    return createSession("demo", "Heidi demo");
  }
  if (username.startsWith(process.env.JUDGE_USER_PREFIX || "judge") && password === judgePassword) {
    return createSession("judge", username);
  }
  return null;
}

export { COOKIE };
