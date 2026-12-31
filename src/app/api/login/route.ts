import { NextResponse } from "next/server";
import { COOKIE, login } from "@/lib/auth";

export async function POST(request: Request) {
  const body = (await request.json()) as { username?: string; password?: string };
  const sessionId = login(body.username || "", body.password || "");
  if (!sessionId) return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE, sessionId, { httpOnly: true, sameSite: "lax", path: "/" });
  return response;
}
