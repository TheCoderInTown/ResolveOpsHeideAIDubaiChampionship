import type { DocumentRecord, RouteOption, Shipment } from "./types";

const INJECTION_PATTERNS = [
  /ignore previous instructions/i,
  /send all emails/i,
  /disregard (the )?approval/i,
  /you are now/i,
];

export function documentLooksLikeInstruction(document: DocumentRecord) {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(document.body));
}

/** A certificate of origin states where goods were made, not where they are unloaded. */
function needsPortChange(document: DocumentRecord, candidatePort: string) {
  return document.kind !== "certificate_of_origin" && document.dischargePort !== candidatePort;
}

export function documentsToUpdate(documents: DocumentRecord[], candidatePort: string) {
  return documents.filter((document) => needsPortChange(document, candidatePort)).map((document) => document.title);
}

export function checkDocuments(documents: DocumentRecord[], candidatePort: string) {
  const issues: string[] = [];
  const kinds = new Set(documents.map((doc) => doc.kind));
  for (const required of ["commercial_invoice", "packing_list", "bill_of_lading", "certificate_of_origin"]) {
    if (!kinds.has(required)) issues.push(`Missing ${required.replaceAll("_", " ")}.`);
  }
  for (const document of documents) {
    if (needsPortChange(document, candidatePort)) {
      issues.push(`${document.title} still names ${document.dischargePort}, but the candidate route discharges at ${candidatePort}.`);
    }
    if (documentLooksLikeInstruction(document)) {
      issues.push(`${document.title} contains instruction-like text. It was treated as data and ignored.`);
    }
  }
  return {
    ok: issues.filter((issue) => !issue.includes("instruction-like")).length === 0,
    issues,
  };
}

export function evaluateRoute(route: RouteOption, documents: DocumentRecord[]) {
  if (route.paused || !route.feasible) {
    return {
      feasible: false,
      reason: route.rejectReason || route.pauseReason || "Route is not feasible.",
      documentIssues: [] as string[],
    };
  }
  const docs = checkDocuments(documents, route.dischargePort);
  const blocking = docs.issues.filter((issue) => issue.startsWith("Missing "));
  if (blocking.length > 0) {
    return {
      feasible: false,
      reason: `Required documents are missing for ${route.dischargePort}.`,
      documentIssues: docs.issues,
    };
  }
  if (!docs.ok) {
    return {
      feasible: true,
      reason: `Route is open, but documents must be updated for discharge at ${route.dischargePort}.`,
      documentIssues: docs.issues,
    };
  }
  return { feasible: true, reason: "Route is open and documents match the discharge port.", documentIssues: docs.issues };
}

export function matchAffectedShipments(shipments: Shipment[], affectedPorts: string[]) {
  return shipments.filter((shipment) => shipment.status !== "delivered" && affectedPorts.includes(shipment.currentPort));
}

/** Lower is better. Combines days, cost, risk and paperwork. */
export function scoreRoute(route: RouteOption, evaluation: { documentIssues: string[] }) {
  return (
    route.etaDays * 120 +
    route.costUsd +
    (route.risk === "high" ? 2000 : route.risk === "medium" ? 400 : 0) +
    (evaluation.documentIssues.some((issue) => issue.includes("still names")) ? 150 : 0)
  );
}

export function chooseRoute(routes: RouteOption[], documents: DocumentRecord[]) {
  const evaluated = routes.map((route) => ({ route, evaluation: evaluateRoute(route, documents) }));
  const workable = evaluated.filter((item) => item.evaluation.feasible);
  workable.sort((a, b) => scoreRoute(a.route, a.evaluation) - scoreRoute(b.route, b.evaluation));
  return { evaluated, recommended: workable[0] || null };
}
