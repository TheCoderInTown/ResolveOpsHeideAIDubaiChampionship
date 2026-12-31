import Link from "next/link";
import type { DashboardState, RouteView } from "@/lib/state";
import { capital, joined, usd } from "./format";

export function Recommendations({ state }: { state: DashboardState }) {
  if (state.recoveries.length === 0) return null;
  const earlier = state.run?.status === "failed";
  return (
    <section className="section" id="recommendations" aria-labelledby="recommendations-title">
      <div className="section-head">
        <h2 id="recommendations-title">Recommendations</h2>
        <p className="muted">{earlier ? "From the earlier run. The latest run stopped before making any." : state.run?.summary}</p>
      </div>
      <div className="recoveries">
        {state.recoveries.map(({ shipmentId, reference, corridor, commodity, explanation, recommended, routes }) => {
          const rejected = routes.filter((route) => !route.workable);
          return (
            <article className="panel recovery" key={reference}>
              <div>
                <h3><Link href={`/shipments/${shipmentId}`}>{reference}</Link></h3>
                <p className="muted small">{corridor.replace("-", " to ")}, {commodity.toLowerCase()}</p>
              </div>
              <p className="route-name" style={{ color: "var(--ink)" }}>{recommended.name}</p>
              <dl className="facts">
                <div><dt>Arrives in</dt><dd>{recommended.etaDays} days</dd></div>
                <div><dt>Cost</dt><dd>{usd(recommended.costUsd)}</dd></div>
                <div><dt>Risk</dt><dd>{capital(recommended.risk)}</dd></div>
              </dl>
              {explanation ? <div><h4>AI explanation</h4><p>{explanation}</p></div> : null}
              {recommended.documentsToUpdate.length ? (
                <div>
                  <h4>Before cargo moves</h4>
                  <p>Update the {joined(recommended.documentsToUpdate.map((title) => title.toLowerCase()))} to name {recommended.dischargePort}.</p>
                </div>
              ) : null}
              {rejected.length ? (
                <div>
                  <h4>Rejected routes</h4>
                  <ul className="rejected small">
                    {rejected.map((route) => <li key={route.id}><strong>{route.name}.</strong> {route.reason}</li>)}
                  </ul>
                </div>
              ) : null}
              <details>
                <summary>Compare all {routes.length} routes</summary>
                <ul className="route-list small">
                  {routes.map((route, index) => (
                    <li key={route.id}>
                      <strong>{route.name}</strong>
                      <span>{route.etaDays} days, {usd(route.costUsd)}</span>
                      <span className="muted">{verdict(route, index)}</span>
                    </li>
                  ))}
                </ul>
              </details>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/** Routes arrive sorted by score, with rejected routes last. */
export function verdict(route: RouteView, index: number) {
  if (!route.workable) return "Rejected";
  if (route.recommended) return `Recommended, ${route.risk} risk`;
  return `Workable, ranked ${index + 1}, ${route.risk} risk`;
}
