import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { seedSession } from "@/lib/seed";

export async function POST() {
  const sessionId = await requireSession();
  if (!sessionId) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const db = getDb();
  for (const table of [
    "recommendations",
    "agent_events",
    "agent_runs",
    "outbox",
    "drafts",
    "route_options",
    "documents",
    "milestones",
    "shipments",
    "disruptions",
    "audit_events",
  ]) {
    db.prepare(`DELETE FROM ${table} WHERE session_id = ?`).run(sessionId);
  }
  seedSession(sessionId);
  return NextResponse.json({ ok: true });
}
