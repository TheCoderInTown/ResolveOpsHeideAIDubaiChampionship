import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { approveDraft, DraftError, rejectDraft } from "@/lib/tools";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const sessionId = await requireSession();
  if (!sessionId) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { action?: unknown; body?: unknown } | null;
  try {
    if (body?.action === "approve") {
      return NextResponse.json(approveDraft(sessionId, id, typeof body.body === "string" ? body.body : undefined));
    }
    if (body?.action === "reject") return NextResponse.json(rejectDraft(sessionId, id));
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    if (error instanceof DraftError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: "The decision could not be saved. Try again." }, { status: 500 });
  }
}
