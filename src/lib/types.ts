export type ShipmentStatus = "in_transit" | "at_risk" | "recovery_pending" | "recovery_approved" | "delivered";

export type Shipment = {
  id: string;
  sessionId: string;
  reference: string;
  origin: string;
  destination: string;
  corridor: string;
  mode: string;
  commodity: string;
  hsCode: string;
  carrier: string;
  vesselOrFlight: string;
  status: ShipmentStatus;
  eta: string;
  currentPort: string;
  plannedDischarge: string;
  valueUsd: number;
  affected: boolean;
  simulated: true;
};

export type Milestone = {
  id: string;
  sessionId: string;
  shipmentId: string;
  label: string;
  location: string;
  plannedAt: string;
  actualAt: string | null;
  state: "done" | "current" | "upcoming" | "blocked";
};

export type DocumentRecord = {
  id: string;
  sessionId: string;
  shipmentId: string;
  kind: string;
  title: string;
  body: string;
  dischargePort: string;
  consignee: string;
};

export type RouteOption = {
  id: string;
  sessionId: string;
  shipmentId: string;
  name: string;
  path: string;
  dischargePort: string;
  costUsd: number;
  etaDays: number;
  risk: "low" | "medium" | "high";
  paused: boolean;
  pauseReason: string | null;
  feasible: boolean;
  rejectReason: string | null;
  source: string;
  sourceDate: string;
};

export type Disruption = {
  id: string;
  sessionId: string;
  title: string;
  summary: string;
  affectedPorts: string[];
  source: string;
  sourceDate: string;
  active: boolean;
};

export type Draft = {
  id: string;
  sessionId: string;
  shipmentId: string;
  audience: string;
  subject: string;
  body: string;
  status: "pending" | "approved" | "rejected" | "edited";
};

export type AgentEvent = {
  id: string;
  sessionId: string;
  runId: string;
  step: number;
  kind: "plan" | "model" | "tool" | "decision" | "approval" | "error" | "replan";
  title: string;
  detail: string;
  evidence: string;
};

export type SessionRecord = {
  id: string;
  role: "demo" | "judge";
  label: string;
  createdAt: string;
};
