import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Brand } from "@/components/Brand";
import { capital, longDate, shipmentStatus, usd } from "@/components/format";
import { verdict } from "@/components/Recommendations";
import { requireSession } from "@/lib/auth";
import { getShipment, listDocuments, listMilestones, listRecommendations } from "@/lib/queries";
import { documentLooksLikeInstruction } from "@/lib/rules";
import { describeRoutes } from "@/lib/state";

export const metadata: Metadata = { title: "Shipment" };

const MILESTONE: Record<string, string> = { done: "Done", blocked: "Held up", upcoming: "Not yet", current: "Now" };

export default async function ShipmentPage({ params }: { params: Promise<{ id: string }> }) {
  const sessionId = await requireSession();
  if (!sessionId) redirect("/login");
  const { id } = await params;
  const shipment = getShipment(sessionId, id);
  if (!shipment) notFound();

  const status = shipmentStatus(shipment.status);
  const documents = listDocuments(sessionId, shipment.id);
  const recommendation = listRecommendations(sessionId).find((item) => item.shipmentId === shipment.id);
  const routes = describeRoutes(sessionId, shipment.id, recommendation?.routeId);
  const changes = routes.find((route) => route.recommended)?.documentsToUpdate ?? [];
  const facts = [
    ["Cargo", shipment.commodity],
    ["HS code", shipment.hsCode],
    ["Carrier", shipment.carrier],
    ["Vessel or truck", shipment.vesselOrFlight],
    ["Where it is", shipment.currentPort],
    ["Planned discharge", shipment.plannedDischarge],
    ["Original arrival", longDate(shipment.eta)],
    ["Cargo value", usd(shipment.valueUsd)],
  ];

  return (
    <>
      <header className="site-header">
        <div className="shell">
          <Link className="brand" href="/" aria-label="Resolve Ops Logistics dashboard"><Brand /></Link>
          <div className="header-info"><span className="tag warn">Simulated data</span></div>
        </div>
      </header>
      <main className="shell">
        <Link className="back" href="/">Back to dashboard</Link>
        <div className="page-title">
          <h1>{shipment.reference}</h1>
          <span className={`tag ${status.tone}`}>{status.label}</span>
        </div>
        <p className="muted">{shipment.origin} to {shipment.destination}</p>

        <dl className="panel key-facts">
          {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>

        <section className="section">
          <div className="section-head"><h2>Timeline</h2></div>
          <ol className="timeline">
            {listMilestones(sessionId, shipment.id).map((item) => (
              <li key={String(item.id)} className={String(item.state)}>
                <strong>{String(item.label)}</strong>
                <p>{String(item.location)}</p>
                <p className="muted small">{MILESTONE[String(item.state)]}, {longDate(String(item.actual_at || item.planned_at))}</p>
              </li>
            ))}
          </ol>
        </section>

        {routes.length ? (
          <section className="section">
            <div className="section-head">
              <h2>Route options</h2>
              <p className="muted">{recommendation ? "Ranked by days, cost, risk and paperwork." : "Run the recovery agent to get a recommendation."}</p>
            </div>
            <div className="panel">
              <table className="data-table" id="routes">
                <thead><tr><th>Route</th><th className="num">Cost</th><th className="num">Days</th><th>Risk</th><th>Result</th></tr></thead>
                <tbody>
                  {routes.map((route, index) => (
                    <tr key={route.id} className={route.recommended ? "pick" : undefined}>
                      <td className="lead-cell"><strong>{route.name}</strong><div className="muted small">{route.path}</div></td>
                      <td className="num" data-label="Cost">{usd(route.costUsd)}</td>
                      <td className="num" data-label="Days">{route.etaDays}</td>
                      <td data-label="Risk">{capital(route.risk)}</td>
                      <td data-label="Result">
                        <span>
                          <strong>{!recommendation && route.workable ? "Open for comparison" : verdict(route, index)}</strong>
                          {route.workable ? null : <span className="muted small" style={{ display: "block" }}>{route.reason}</span>}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        <section className="section" id="documents">
          <div className="section-head">
            <h2>Documents</h2>
            <p className="muted">Document text is treated as data. It can never make the agent act.</p>
          </div>
          <div className="documents">
            {documents.map((document) => {
              const flagged = documentLooksLikeInstruction(document);
              return (
                <article className={`panel document ${flagged ? "flagged" : ""}`} key={document.id}>
                  <h3>{document.title}</h3>
                  <p>{document.body}</p>
                  {changes.includes(document.title) ? <p><span className="tag warn">Update the discharge port</span></p> : null}
                  {flagged ? <p><span className="tag warn">Contains an instruction. The agent ignored it.</span></p> : null}
                </article>
              );
            })}
          </div>
        </section>
        <footer className="site-footer">All shipment, quote and document data is simulated.</footer>
      </main>
    </>
  );
}
