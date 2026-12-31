import { NextResponse } from "next/server";
import {
  COOKIE,
  clearLoginFailures,
  clientAddress,
  cookieOptions,
  isLoginBlocked,
  login,
  passwordsConfigured,
  recordLoginFailure,
  removeExpiredSessions,
} from "@/lib/auth";

export async function POST(request: Request) {
  const address = clientAddress(request.headers);
  if (isLoginBlocked(address)) {
    return NextResponse.json({ error: "Too many failed attempts. Wait 15 minutes, then try again." }, { status: 429 });
  }
  if (!passwordsConfigured()) {
    return NextResponse.json({ error: "Sign-in is switched off until unique passwords are set on the server." }, { status: 503 });
  }
  const body = (await request.json().catch(() => null)) as { username?: unknown; password?: unknown } | null;
  const sessionId = login(String(body?.username ?? ""), String(body?.password ?? ""));
  if (!sessionId) {
    recordLoginFailure(address);
    return NextResponse.json({ error: "Those details were not accepted." }, { status: 401 });
  }
  clearLoginFailures(address);
  removeExpiredSessions();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE, sessionId, cookieOptions());
  return response;
}
