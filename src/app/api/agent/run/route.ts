import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { runRecoveryAgent } from "@/lib/agent";
import { isRunActive } from "@/lib/queries";

export async function POST(request: Request) {
  const sessionId = await requireSession();
  if (!sessionId) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (isRunActive(sessionId)) {
    return NextResponse.json({ error: "The agent is already working on this recovery." }, { status: 409 });
  }
  const body = ((await request.json().catch(() => null)) || {}) as Record<string, unknown>;
  const result = await runRecoveryAgent(sessionId, {
    replan: body.replan === true,
    forceOutage: body.forceOutage === true,
    recorded: body.recorded === true,
  });
  return NextResponse.json(result);
}
