import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import {
  getDisruption,
  getSession,
  latestRun,
  listAudit,
  listDrafts,
  listEvents,
  listOutbox,
  listRecommendations,
  listShipments,
} from "@/lib/queries";
import { currentUsage, dailyCap } from "@/lib/usage";

export async function GET() {
  const sessionId = await requireSession();
  if (!sessionId) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  return NextResponse.json({
    simulated: true,
    session: getSession(sessionId),
    disruption: getDisruption(sessionId),
    shipments: listShipments(sessionId),
    drafts: listDrafts(sessionId),
    events: listEvents(sessionId),
    recommendations: listRecommendations(sessionId),
    outbox: listOutbox(sessionId),
    audit: listAudit(sessionId),
    run: latestRun(sessionId) || null,
    usage: { requests: currentUsage(), cap: dailyCap() },
    liveModelConfigured: Boolean(process.env.AI_API_KEY),
  });
}
