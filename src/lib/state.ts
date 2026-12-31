import {
  getDisruption,
  getSession,
  latestRun,
  listAudit,
  listDocuments,
  listDrafts,
  listEvents,
  listOutbox,
  listRecommendations,
  listRoutes,
  listShipments,
} from "./queries";
import { documentsToUpdate, evaluateRoute, scoreRoute } from "./rules";

/** One route as shown to the importer, with the rule engine's verdict. */
export function describeRoutes(sessionId: string, shipmentId: string, recommendedId?: string) {
  const documents = listDocuments(sessionId, shipmentId);
  return listRoutes(sessionId, shipmentId)
    .map((route) => {
      const evaluation = evaluateRoute(route, documents);
      return {
        id: route.id,
        name: route.name,
        path: route.path,
        dischargePort: route.dischargePort,
        costUsd: route.costUsd,
        etaDays: route.etaDays,
        risk: route.risk,
        source: route.source,
        sourceDate: route.sourceDate,
        workable: evaluation.feasible,
        reason: evaluation.reason,
        score: evaluation.feasible ? scoreRoute(route, evaluation) : null,
        recommended: route.id === recommendedId,
        documentsToUpdate: evaluation.feasible ? documentsToUpdate(documents, route.dischargePort) : [],
      };
    })
    .sort((a, b) => (a.score ?? Infinity) - (b.score ?? Infinity));
}

export function buildState(sessionId: string) {
  const shipments = listShipments(sessionId);
  const recoveries = listRecommendations(sessionId)
    .map((item) => {
      const shipment = shipments.find((entry) => entry.id === item.shipmentId);
      const routes = describeRoutes(sessionId, item.shipmentId, item.routeId);
      const recommended = routes.find((route) => route.recommended);
      return shipment && recommended
        ? { shipmentId: shipment.id, reference: shipment.reference, corridor: shipment.corridor, commodity: shipment.commodity, explanation: item.explanation, recommended, routes }
        : null;
    })
    .filter((item) => item !== null)
    .sort((a, b) => a.reference.localeCompare(b.reference));

  return {
    session: getSession(sessionId),
    disruption: getDisruption(sessionId),
    shipments: [...shipments].sort((a, b) => Number(b.affected) - Number(a.affected)).map(({ id, reference, corridor, commodity, currentPort, status, eta, affected }) => ({ id, reference, corridor, commodity, currentPort, status, eta, affected })),
    drafts: listDrafts(sessionId),
    events: listEvents(sessionId),
    recoveries,
    queued: listOutbox(sessionId).length,
    audit: listAudit(sessionId),
    run: latestRun(sessionId),
    modelConfigured: Boolean(process.env.AI_API_KEY),
  };
}

export type DashboardState = ReturnType<typeof buildState>;
export type RouteView = ReturnType<typeof describeRoutes>[number];
