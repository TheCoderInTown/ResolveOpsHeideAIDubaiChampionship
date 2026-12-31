import { getDb } from "./db";
import { id } from "./ids";
import { chooseRoute, matchAffectedShipments } from "./rules";
import { getDisruption, getShipment, listDocuments, listRoutes, listShipments, writeAudit } from "./queries";

export const TOOL_NAMES = [
  "get_disruption",
  "list_shipments",
  "match_affected_shipments",
  "compare_routes",
  "check_documents",
  "create_drafts",
] as const;

export function runTool(sessionId: string, name: string, args: Record<string, string> = {}) {
  if (name === "get_disruption") return getDisruption(sessionId);
  if (name === "list_shipments") return listShipments(sessionId);
  if (name === "match_affected_shipments") {
    const disruption = getDisruption(sessionId);
    return matchAffectedShipments(listShipments(sessionId), disruption?.affectedPorts || []);
  }
  if (name === "compare_routes") {
    const shipment = getShipment(sessionId, args.shipmentId);
    if (!shipment) throw new Error("Shipment not found");
    return chooseRoute(listRoutes(sessionId, shipment.id), listDocuments(sessionId, shipment.id));
  }
  if (name === "check_documents") {
    const shipment = getShipment(sessionId, args.shipmentId);
    if (!shipment) throw new Error("Shipment not found");
    return listDocuments(sessionId, shipment.id);
  }
  if (name === "create_drafts") {
    return createDrafts(sessionId, args.shipmentId, args.routeName, args.reason);
  }
  throw new Error(`Unknown or forbidden tool: ${name}`);
}

function createDrafts(sessionId: string, shipmentId: string, routeName: string, reason: string) {
  const shipment = getShipment(sessionId, shipmentId);
  if (!shipment) throw new Error("Shipment not found");
  const db = getDb();
  const drafts = [
    {
      audience: "Carrier",
      subject: `Recovery request for ${shipment.reference}`,
      body: `Please confirm availability of ${routeName} for ${shipment.reference}. Reason: ${reason}. This is a draft only. Resolve Ops will not send it without importer approval. SIMULATED COMMUNICATION.`,
    },
    {
      audience: "Supplier",
      subject: `Document update needed for ${shipment.reference}`,
      body: `We may need documents updated if the discharge port changes for ${shipment.reference}. Please hold originals until we confirm. Draft only. SIMULATED COMMUNICATION.`,
    },
  ];
  const created = [];
  for (const draft of drafts) {
    const draftId = id("drf");
    db.prepare(
      `INSERT INTO drafts (id, session_id, shipment_id, audience, subject, body, status) VALUES (?, ?, ?, ?, ?, ?, 'pending')`
    ).run(draftId, sessionId, shipment.id, draft.audience, draft.subject, draft.body);
    created.push({ id: draftId, ...draft, status: "pending" });
  }
  return created;
}

export function approveDraft(sessionId: string, draftId: string, editedBody?: string) {
  const db = getDb();
  const draft = db.prepare(`SELECT * FROM drafts WHERE id = ? AND session_id = ?`).get(draftId, sessionId) as
    | Record<string, unknown>
    | undefined;
  if (!draft) throw new Error("Draft not found");
  if (editedBody) {
    db.prepare(`UPDATE drafts SET body = ?, status = 'edited' WHERE id = ?`).run(editedBody, draftId);
  }
  db.prepare(`UPDATE drafts SET status = 'approved' WHERE id = ?`).run(draftId);
  db.prepare(`INSERT INTO outbox (id, session_id, draft_id, queued_at, simulated) VALUES (?, ?, ?, ?, 1)`).run(
    id("out"),
    sessionId,
    draftId,
    new Date().toISOString()
  );
  db.prepare(`UPDATE shipments SET status = 'recovery_approved' WHERE id = ? AND session_id = ?`).run(
    String(draft.shipment_id),
    sessionId
  );
  writeAudit(sessionId, "importer", "approve_draft", `Approved ${String(draft.subject)} into the simulated outbox.`);
  return { ok: true, simulated: true };
}

export function rejectDraft(sessionId: string, draftId: string) {
  const db = getDb();
  const draft = db.prepare(`SELECT * FROM drafts WHERE id = ? AND session_id = ?`).get(draftId, sessionId);
  if (!draft) throw new Error("Draft not found");
  db.prepare(`UPDATE drafts SET status = 'rejected' WHERE id = ?`).run(draftId);
  writeAudit(sessionId, "importer", "reject_draft", `Rejected draft ${draftId}. Nothing was queued.`);
  return { ok: true };
}
