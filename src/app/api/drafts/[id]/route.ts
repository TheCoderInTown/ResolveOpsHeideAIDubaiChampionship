import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { approveDraft, rejectDraft } from "@/lib/tools";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const sessionId = await requireSession();
  if (!sessionId) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { id } = await context.params;
  const body = (await request.json()) as { action?: string; body?: string };
  try {
    if (body.action === "approve") return NextResponse.json(approveDraft(sessionId, id, body.body));
    if (body.action === "reject") return NextResponse.json(rejectDraft(sessionId, id));
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed" }, { status: 400 });
  }
}
