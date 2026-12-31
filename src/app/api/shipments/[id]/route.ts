import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { getShipment, listDocuments, listMilestones, listRoutes } from "@/lib/queries";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const sessionId = await requireSession();
  if (!sessionId) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { id } = await context.params;
  const shipment = getShipment(sessionId, id);
  if (!shipment) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({
    shipment,
    milestones: listMilestones(sessionId, shipment.id),
    documents: listDocuments(sessionId, shipment.id),
    routes: listRoutes(sessionId, shipment.id),
  });
}
