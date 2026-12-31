"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RouteMap } from "./RouteMap";

type State = {
  session: { role: string; label: string } | null;
  disruption: { title: string; summary: string; source: string; sourceDate: string } | null;
  shipments: Array<{
    id: string;
    reference: string;
    corridor: string;
    commodity: string;
    currentPort: string;
    status: string;
    eta: string;
    affected: boolean;
  }>;
  drafts: Array<{ id: string; audience: string; subject: string; body: string; status: string }>;
  events: Array<{ id: string; title: string; detail: string; evidence: string; kind: string }>;
  recommendations: Array<{ shipment_id: string; reason: string }>;
  outbox: Array<{ id: string }>;
  audit: Array<{ id: string; actor: string; action: string; detail: string; createdAt: string }>;
  run: { status: string; mode: string; summary: string } | null;
  liveModelConfigured: boolean;
};

export function Dashboard() {
  const [state, setState] = useState<State | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [outage, setOutage] = useState(false);

  async function load() {
    const response = await fetch("/api/state");
    if (response.status === 401) {
      window.location.href = "/login";
      return;
    }
    setState(await response.json());
  }

  useEffect(() => {
    load();
  }, []);

  async function runAgent(options: { replan?: boolean; recorded?: boolean; forceOutage?: boolean } = {}) {
    setBusy(true);
    setMessage("");
    const response = await fetch("/api/agent/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(options),
    });
    const result = await response.json();
    if (result.status === "failed") {
      setOutage(true);
      setMessage("The live agent stopped and did not invent a recovery. You can play a labelled recorded run.");
    } else {
      setOutage(false);
      setMessage(
        result.mode === "recorded-run"
          ? "Labelled recorded run complete. Review the drafts before anything is queued."
          : "Recovery prepared. Review the drafts before anything is queued."
      );
    }
    await load();
    setBusy(false);
  }

  async function decide(id: string, action: "approve" | "reject", body?: string) {
    await fetch(`/api/drafts/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, body }),
    });
    await load();
  }

  async function resetDemo() {
    await fetch("/api/reset", { method: "POST" });
    setOutage(false);
    setMessage("Demo reset. All data in this session is simulated.");
    await load();
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    window.location.href = "/login";
  }

  if (!state) return <main className="shell">Loading Resolve Ops…</main>;

  const affected = state.shipments.filter((item) => item.affected);

  return (
    <main className="shell">
      <header className="topbar">
        <div>
          <div className="brand">Resolve <span>Ops</span> Logistics</div>
          <p className="muted">Import recovery for Dubai. All shipment data on this screen is simulated.</p>
          <p className="muted">Sandbox: {state.session?.label} ({state.session?.role}). Live model: {state.liveModelConfigured ? "configured" : "not configured; tool planner in use"}.</p>
        </div>
        <div className="actions">
          <button className="btn" disabled={busy} onClick={() => runAgent()}>Run recovery agent</button>
          <button className="btn secondary" disabled={busy} onClick={() => runAgent({ replan: true })}>Replay with withdrawn quote</button>
          <button className="btn secondary" disabled={busy} onClick={() => runAgent({ forceOutage: true })}>Simulate AI outage</button>
          <button className="btn secondary" onClick={resetDemo}>Reset demo</button>
          <button className="btn secondary" onClick={logout}>Sign out</button>
        </div>
      </header>

      {message ? <p className="badge ok">{message}</p> : null}
      {outage ? (
        <p>
          <button className="btn" disabled={busy} onClick={() => runAgent({ recorded: true })}>Play labelled recorded run</button>
        </p>
      ) : null}

      <section className="grid grid-3" style={{ marginTop: 16 }}>
        <article className="card">
          <p className="muted">Open disruption</p>
          <h2>{state.disruption?.title}</h2>
          <p>{state.disruption?.summary}</p>
          <p className="muted">Source: {state.disruption?.source}, {state.disruption?.sourceDate}</p>
        </article>
        <article className="card">
          <p className="muted">Affected shipments</p>
          <h2>{affected.length}</h2>
          <p>Unaffected records stay unmarked. The domestic delivered shipment is the control case.</p>
        </article>
        <article className="card">
          <p className="muted">Human control</p>
          <h2>{state.outbox.length} queued</h2>
          <p>The agent can draft and recommend. Only you can approve a draft into the simulated outbox.</p>
        </article>
      </section>

      <section className="card" style={{ marginTop: 16 }}>
        <h2>Gulf recovery map</h2>
        <RouteMap />
        <p className="muted">Schematic map for the demonstration. It is not live vessel tracking.</p>
      </section>

      <section className="card" style={{ marginTop: 16 }}>
        <h2>Shipments</h2>
        <table>
          <thead>
            <tr>
              <th>Reference</th>
              <th>Corridor</th>
              <th>Cargo</th>
              <th>Now</th>
              <th>Status</th>
              <th>ETA</th>
            </tr>
          </thead>
          <tbody>
            {state.shipments.map((shipment) => (
              <tr key={shipment.id}>
                <td><Link href={`/shipments/${shipment.id}`}>{shipment.reference}</Link></td>
                <td>{shipment.corridor}</td>
                <td>{shipment.commodity}</td>
                <td>{shipment.currentPort}</td>
                <td><span className={`badge ${shipment.affected ? "warn" : "ok"}`}>{shipment.status}</span></td>
                <td>{shipment.eta}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="grid grid-2" style={{ marginTop: 16 }}>
        <article className="card">
          <h2>Agent workspace</h2>
          {state.run ? <p className="muted">Last run: {state.run.status} via {state.run.mode}</p> : <p className="muted">No run yet.</p>}
          {state.run?.summary ? <p>{state.run.summary}</p> : null}
          <ol>
            {state.events.map((event) => (
              <li key={event.id} style={{ marginBottom: 12 }}>
                <strong>{event.title}</strong>
                <div>{event.detail}</div>
                <div className="muted">{event.evidence}</div>
              </li>
            ))}
          </ol>
        </article>
        <article className="card">
          <h2>Recommendations</h2>
          {state.recommendations.length === 0 ? <p className="muted">Run the agent to prepare a recovery.</p> : null}
          {state.recommendations.map((item, index) => (
            <p key={index}>{item.reason}</p>
          ))}
          <h2>Customs note</h2>
          <p>Confirmed: Dubai Customs publishes a service guide. Uncertain: this demo does not predict clearance time or duty. Source: Dubai Customs Service Guide 2025.</p>
        </article>
      </section>

      <section className="card" style={{ marginTop: 16 }}>
        <h2>Draft communications</h2>
        {state.drafts.length === 0 ? <p className="muted">No drafts yet.</p> : null}
        {state.drafts.map((draft) => (
          <article key={draft.id} style={{ borderTop: "1px solid #23405f", paddingTop: 12, marginTop: 12 }}>
            <p><span className="badge">{draft.status}</span> {draft.audience}: {draft.subject}</p>
            <textarea
              defaultValue={draft.body}
              rows={4}
              className="draft-body"
              id={`draft-${draft.id}`}
            />
            <div className="actions" style={{ marginTop: 8 }}>
              <button
                className="btn"
                disabled={draft.status === "approved"}
                onClick={() => {
                  const field = document.getElementById(`draft-${draft.id}`) as HTMLTextAreaElement;
                  decide(draft.id, "approve", field.value);
                }}
              >
                Approve to simulated outbox
              </button>
              <button className="btn danger" disabled={draft.status !== "pending"} onClick={() => decide(draft.id, "reject")}>Reject</button>
            </div>
          </article>
        ))}
      </section>

      <section className="card" style={{ marginTop: 16 }}>
        <h2>Action history</h2>
        {state.audit.length === 0 ? <p className="muted">No human or agent actions recorded yet.</p> : null}
        <ul>
          {state.audit.map((item) => (
            <li key={item.id}>
              <strong>{item.actor}</strong> · {item.action} · {item.detail}
              <div className="muted">{item.createdAt}</div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
