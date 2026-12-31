import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { buildState } from "@/lib/state";

export async function GET() {
  const sessionId = await requireSession();
  if (!sessionId) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  return NextResponse.json(buildState(sessionId), { headers: { "Cache-Control": "no-store" } });
}
