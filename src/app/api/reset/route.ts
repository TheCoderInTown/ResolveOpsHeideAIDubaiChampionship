import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { isRunActive } from "@/lib/queries";
import { resetSession } from "@/lib/seed";

export async function POST() {
  const sessionId = await requireSession();
  if (!sessionId) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (isRunActive(sessionId)) {
    return NextResponse.json({ error: "The agent is still working. Reset when it has finished." }, { status: 409 });
  }
  resetSession(sessionId);
  return NextResponse.json({ ok: true });
}
