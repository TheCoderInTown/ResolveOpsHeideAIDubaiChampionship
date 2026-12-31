import Link from "next/link";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { getShipment, listDocuments, listMilestones, listRoutes } from "@/lib/queries";

export default async function ShipmentPage({ params }: { params: Promise<{ id: string }> }) {
  const sessionId = await requireSession();
  if (!sessionId) redirect("/login");
  const { id } = await params;
  const shipment = getShipment(sessionId, id);
  if (!shipment) return <main className="shell">Shipment not found.</main>;
  const milestones = listMilestones(sessionId, shipment.id);
  const documents = listDocuments(sessionId, shipment.id);
  const routes = listRoutes(sessionId, shipment.id);

  return (
    <main className="shell">
      <p><Link href="/">Back to dashboard</Link></p>
      <p className="badge warn">SIMULATED SHIPMENT</p>
      <h1>{shipment.reference}</h1>
      <p className="muted">{shipment.corridor} · {shipment.commodity} · HS {shipment.hsCode}</p>
      <section className="card">
        <h2>Timeline</h2>
        <div className="timeline">
          {milestones.map((item) => (
            <div className="step" key={String(item.id)}>
              <strong>{String(item.label)}</strong>
              <div>{String(item.location)}</div>
              <div className="muted">{String(item.state)}</div>
            </div>
          ))}
        </div>
      </section>
      <section className="card" style={{ marginTop: 16 }}>
        <h2>Documents</h2>
        {documents.map((document) => (
          <article key={document.id} style={{ marginBottom: 12 }}>
            <strong>{document.title}</strong>
            <p>{document.body}</p>
          </article>
        ))}
      </section>
      <section className="card" style={{ marginTop: 16 }}>
        <h2>Document check</h2>
        <p>Documents currently name {shipment.plannedDischarge}. A recovery that discharges elsewhere needs updated paperwork before it is treated as fully ready.</p>
        <p className="muted">Instruction-like text inside a document is displayed as data and cannot trigger a send.</p>
      </section>
      <section className="card" style={{ marginTop: 16 }}>
        <h2>Route options</h2>
        <table>
          <thead>
            <tr>
              <th>Option</th>
              <th>Cost USD</th>
              <th>Days</th>
              <th>Risk</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {routes.map((route) => (
              <tr key={route.id}>
                <td>{route.name}<div className="muted">{route.path}</div></td>
                <td>{route.costUsd}</td>
                <td>{route.etaDays}</td>
                <td>{route.risk}</td>
                <td>{route.paused || !route.feasible ? route.rejectReason || route.pauseReason : "Open for comparison"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
