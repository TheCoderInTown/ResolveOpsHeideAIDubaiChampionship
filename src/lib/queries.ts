import { getDb } from "./db";
import { id } from "./ids";
import type { AgentEvent, Disruption, DocumentRecord, Draft, RouteOption, Shipment } from "./types";

function bool(value: unknown) {
  return Number(value) === 1;
}

export function listShipments(sessionId: string): Shipment[] {
  const rows = getDb().prepare(`SELECT * FROM shipments WHERE session_id = ? ORDER BY reference`).all(sessionId) as Record<string, unknown>[];
  return rows.map((row) => ({
    id: String(row.id),
    sessionId: String(row.session_id),
    reference: String(row.reference),
    origin: String(row.origin),
    destination: String(row.destination),
    corridor: String(row.corridor),
    mode: String(row.mode),
    commodity: String(row.commodity),
    hsCode: String(row.hs_code),
    carrier: String(row.carrier),
    vesselOrFlight: String(row.vessel_or_flight),
    status: row.status as Shipment["status"],
    eta: String(row.eta),
    currentPort: String(row.current_port),
    plannedDischarge: String(row.planned_discharge),
    valueUsd: Number(row.value_usd),
    affected: bool(row.affected),
    simulated: true,
  }));
}

export function getShipment(sessionId: string, shipmentId: string) {
  return listShipments(sessionId).find((item) => item.id === shipmentId || item.reference === shipmentId) || null;
}

export function listMilestones(sessionId: string, shipmentId: string) {
  return getDb()
    .prepare(`SELECT * FROM milestones WHERE session_id = ? AND shipment_id = ?`)
    .all(sessionId, shipmentId) as Record<string, unknown>[];
}

export function listDocuments(sessionId: string, shipmentId?: string): DocumentRecord[] {
  const rows = (
    shipmentId
      ? getDb().prepare(`SELECT * FROM documents WHERE session_id = ? AND shipment_id = ?`).all(sessionId, shipmentId)
      : getDb().prepare(`SELECT * FROM documents WHERE session_id = ?`).all(sessionId)
  ) as Record<string, unknown>[];
  return rows.map((row) => ({
    id: String(row.id),
    sessionId: String(row.session_id),
    shipmentId: String(row.shipment_id),
    kind: String(row.kind),
    title: String(row.title),
    body: String(row.body),
    dischargePort: String(row.discharge_port),
    consignee: String(row.consignee),
  }));
}

export function listRoutes(sessionId: string, shipmentId: string): RouteOption[] {
  const rows = getDb()
    .prepare(`SELECT * FROM route_options WHERE session_id = ? AND shipment_id = ?`)
    .all(sessionId, shipmentId) as Record<string, unknown>[];
  return rows.map((row) => ({
    id: String(row.id),
    sessionId: String(row.session_id),
    shipmentId: String(row.shipment_id),
    name: String(row.name),
    path: String(row.path),
    dischargePort: String(row.discharge_port),
    costUsd: Number(row.cost_usd),
    etaDays: Number(row.eta_days),
    risk: row.risk as RouteOption["risk"],
    paused: bool(row.paused),
    pauseReason: row.pause_reason ? String(row.pause_reason) : null,
    feasible: bool(row.feasible),
    rejectReason: row.reject_reason ? String(row.reject_reason) : null,
    source: String(row.source),
    sourceDate: String(row.source_date),
  }));
}

export function getDisruption(sessionId: string): Disruption | null {
  const row = getDb().prepare(`SELECT * FROM disruptions WHERE session_id = ? AND active = 1`).get(sessionId) as
    | Record<string, unknown>
    | undefined;
  if (!row) return null;
  return {
    id: String(row.id),
    sessionId: String(row.session_id),
    title: String(row.title),
    summary: String(row.summary),
    affectedPorts: JSON.parse(String(row.affected_ports)) as string[],
    source: String(row.source),
    sourceDate: String(row.source_date),
    active: true,
  };
}

export function listDrafts(sessionId: string): Draft[] {
  const rows = getDb().prepare(`SELECT * FROM drafts WHERE session_id = ? ORDER BY audience, subject`).all(sessionId) as Record<string, unknown>[];
  return rows.map((row) => ({
    id: String(row.id),
    sessionId: String(row.session_id),
    shipmentId: String(row.shipment_id),
    audience: String(row.audience),
    subject: String(row.subject),
    body: String(row.body),
    status: row.status as Draft["status"],
  }));
}

export function listEvents(sessionId: string, runId?: string): AgentEvent[] {
  const latest = latestRun(sessionId);
  const selectedRun = runId || latest?.id;
  const rows = (
    selectedRun
      ? getDb().prepare(`SELECT * FROM agent_events WHERE session_id = ? AND run_id = ? ORDER BY step`).all(sessionId, selectedRun)
      : []
  ) as Record<string, unknown>[];
  return rows.map((row) => ({
    id: String(row.id),
    sessionId: String(row.session_id),
    runId: String(row.run_id),
    step: Number(row.step),
    kind: row.kind as AgentEvent["kind"],
    title: String(row.title),
    detail: String(row.detail),
    evidence: String(row.evidence),
  }));
}

export function listRecommendations(sessionId: string) {
  const rows = getDb().prepare(`SELECT * FROM recommendations WHERE session_id = ?`).all(sessionId) as Record<string, unknown>[];
  return rows.map((row) => ({
    shipmentId: String(row.shipment_id),
    routeId: String(row.route_id),
    reason: String(row.reason),
    explanation: row.explanation ? String(row.explanation) : null,
  }));
}

export function listOutbox(sessionId: string) {
  return getDb().prepare(`SELECT * FROM outbox WHERE session_id = ?`).all(sessionId) as Record<string, unknown>[];
}

/** A run that has not finished after this long was interrupted, for example by a restart. */
const STALE_RUN_MS = 2 * 60 * 1000;

export function latestRun(sessionId: string) {
  const row = getDb()
    .prepare(`SELECT * FROM agent_runs WHERE session_id = ? ORDER BY started_at DESC, rowid DESC LIMIT 1`)
    .get(sessionId) as Record<string, unknown> | undefined;
  if (!row) return null;
  const stale = row.status === "running" && Date.now() - Date.parse(String(row.started_at)) > STALE_RUN_MS;
  return {
    id: String(row.id),
    status: (stale ? "failed" : String(row.status)) as "running" | "awaiting_approval" | "failed",
    mode: String(row.mode),
    summary: stale ? "The last run was interrupted. Run the agent again." : row.summary ? String(row.summary) : "",
  };
}

export function isRunActive(sessionId: string) {
  return latestRun(sessionId)?.status === "running";
}

export function getSession(sessionId: string) {
  const row = getDb().prepare(`SELECT * FROM sessions WHERE id = ?`).get(sessionId) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    id: String(row.id),
    role: String(row.role),
    label: String(row.label),
    createdAt: String(row.created_at),
  };
}

export function listAudit(sessionId: string) {
  const rows = getDb()
    .prepare(`SELECT * FROM audit_events WHERE session_id = ? ORDER BY created_at DESC, rowid DESC`)
    .all(sessionId) as Record<string, unknown>[];
  return rows.map((row) => ({
    id: String(row.id),
    actor: String(row.actor),
    action: String(row.action),
    detail: String(row.detail),
    createdAt: String(row.created_at),
  }));
}

export function writeAudit(sessionId: string, actor: string, action: string, detail: string) {
  getDb()
    .prepare(`INSERT INTO audit_events (id, session_id, actor, action, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)`)
    .run(id("aud"), sessionId, actor, action, detail, new Date().toISOString());
}
