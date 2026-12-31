import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { runRecoveryAgent } from "@/lib/agent";

export async function POST(request: Request) {
  const sessionId = await requireSession();
  if (!sessionId) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const body = (await request.json().catch(() => ({}))) as { replan?: boolean; forceOutage?: boolean; recorded?: boolean };
  const result = await runRecoveryAgent(sessionId, body);
  return NextResponse.json(result);
}
