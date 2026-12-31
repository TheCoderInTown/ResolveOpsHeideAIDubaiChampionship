import { getDb, transaction } from "./db";
import { id } from "./ids";
import { chooseRoute, documentsToUpdate, matchAffectedShipments } from "./rules";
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
    return createDrafts(sessionId, args.shipmentId, args.routeName);
  }
  throw new Error(`Unknown or forbidden tool: ${name}`);
}

function createDrafts(sessionId: string, shipmentId: string, routeName: string) {
  const shipment = getShipment(sessionId, shipmentId);
  const route = shipment && listRoutes(sessionId, shipment.id).find((item) => item.name === routeName);
  if (!shipment || !route) throw new Error("Shipment or route not found");
  const documents = documentsToUpdate(listDocuments(sessionId, shipment.id), route.dischargePort);
  const db = getDb();
  const closing = "Kind regards,\nResolve Demo Imports LLC\n\nSIMULATED COMMUNICATION";
  const drafts = [
    {
      audience: "Carrier",
      subject: `Recovery request for ${shipment.reference}`,
      body: `Hello,\n\nShipment ${shipment.reference} is held at ${shipment.currentPort}. Please confirm whether you can offer this recovery:\n\nRoute: ${route.path}\nQuoted cost: USD ${route.costUsd.toLocaleString("en-US")}\nExpected time: ${route.etaDays} days\n\nPlease also tell us how long the quote is valid. Do not change the booking until we confirm in writing.\n\n${closing}`,
    },
    {
      audience: "Supplier",
      subject: `Document update needed for ${shipment.reference}`,
      body: `Hello,\n\nThe discharge port for ${shipment.reference} may change from ${shipment.plannedDischarge} to ${route.dischargePort}. If we confirm the change, we will need updated versions of:\n\n${documents.map((title) => `- ${title}`).join("\n")}\n\nPlease tell us how quickly you can prepare them, and hold the originals until we confirm.\n\n${closing}`,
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

const MAX_DRAFT_LENGTH = 5000;

/** A problem the importer can understand and act on. */
export class DraftError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

function pendingDraft(sessionId: string, draftId: string) {
  const draft = getDb().prepare(`SELECT * FROM drafts WHERE id = ? AND session_id = ?`).get(draftId, sessionId) as Record<string, unknown> | undefined;
  if (!draft) throw new DraftError("This draft no longer exists. A newer run may have replaced it.", 404);
  if (draft.status !== "pending") throw new DraftError(`This draft was already ${String(draft.status)}.`, 409);
  return draft;
}

export function approveDraft(sessionId: string, draftId: string, editedBody?: string) {
  return transaction(() => {
    const db = getDb();
    const draft = pendingDraft(sessionId, draftId);
    const body = editedBody === undefined ? String(draft.body) : editedBody.trim();
    if (!body) throw new DraftError("The message is empty. Add some text before approving it.", 400);
    if (body.length > MAX_DRAFT_LENGTH) throw new DraftError(`Keep the message under ${MAX_DRAFT_LENGTH} characters.`, 400);
    const edited = body !== String(draft.body).trim();
    db.prepare(`UPDATE drafts SET body = ?, status = 'approved' WHERE id = ?`).run(body, draftId);
    db.prepare(`INSERT INTO outbox (id, session_id, draft_id, queued_at, simulated) VALUES (?, ?, ?, ?, 1)`).run(id("out"), sessionId, draftId, new Date().toISOString());
    db.prepare(`UPDATE shipments SET status = 'recovery_approved' WHERE id = ? AND session_id = ?`).run(String(draft.shipment_id), sessionId);
    writeAudit(sessionId, "importer", "approve_draft", `Approved ${edited ? "with edits" : "as drafted"}: ${String(draft.audience)}, ${String(draft.subject)}. Added to the simulated outbox.`);
    return { ok: true, simulated: true };
  });
}

export function rejectDraft(sessionId: string, draftId: string) {
  return transaction(() => {
    const draft = pendingDraft(sessionId, draftId);
    getDb().prepare(`UPDATE drafts SET status = 'rejected' WHERE id = ?`).run(draftId);
    writeAudit(sessionId, "importer", "reject_draft", `Rejected: ${String(draft.audience)}, ${String(draft.subject)}. Nothing was queued.`);
    return { ok: true };
  });
}
