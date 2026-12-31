import { NextResponse } from "next/server";
import { COOKIE, cookieOptions, requireSession } from "@/lib/auth";
import { deleteSession } from "@/lib/seed";

export async function POST() {
  // Remove the sandbox too, so a copied cookie stops working after sign-out.
  const sessionId = await requireSession();
  if (sessionId) deleteSession(sessionId);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE, "", { ...cookieOptions(), maxAge: 0 });
  return response;
}
