"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { appUrl } from "@/lib/paths";
import type { DashboardState } from "@/lib/state";
import { Activity } from "./Activity";
import { Approvals, type Decide } from "./Approvals";
import { get, post } from "./api";
import { Brand } from "./Brand";
import { longDate, shipmentStatus } from "./format";
import { Progress } from "./Progress";
import { Recommendations } from "./Recommendations";
import { RouteMap, type MapState } from "./RouteMap";

type RunOptions = { replan?: boolean; recorded?: boolean; forceOutage?: boolean };
type Message = { text: string; tone: "" | "warn" | "bad" };

const POLL_MS = 1000;

export function Dashboard() {
  const [state, setState] = useState<DashboardState | null>(null);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState<Message | null>(null);
  const [loadError, setLoadError] = useState("");
  const latestLoad = useRef(0);

  const load = useCallback(async () => {
    const request = ++latestLoad.current;
    const result = await get<DashboardState>("api/state");
    if (request !== latestLoad.current) return;
    if (result.ok) {
      setState(result.data);
      setLoadError("");
    } else if (result.status === 401) {
      window.location.assign(appUrl("login"));
    } else {
      setLoadError(result.error);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Follow a run live, including one that was already going when the page opened.
  const running = busy === "run" || state?.run?.status === "running";
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, [running, load]);

  async function act<T>(name: string, path: string, body: unknown, onDone: (data: T) => Message | null) {
    setBusy(name);
    setMessage(null);
    const result = await post<T>(path, body);
    if (!result.ok && result.status === 401) {
      window.location.assign(appUrl("login"));
      return false;
    }
    await load();
    setMessage(result.ok ? onDone(result.data) : { text: result.error, tone: "bad" });
    setBusy("");
    return result.ok;
  }

  const runAgent = (options: RunOptions = {}) =>
    act<{ status: string; mode: string }>("run", "api/agent/run", options, ({ status, mode }) => {
      if (status === "failed") {
        return { text: options.forceOutage ? "The live agent stopped and did not invent a recovery. You can play a labelled recorded run." : "The agent stopped safely. Nothing was sent. Try again, or play a labelled recorded run.", tone: "warn" };
      }
      if (mode === "recorded-run") return { text: "Labelled recorded run complete. Review the drafts before anything is queued.", tone: "" };
      if (mode === "planner-fallback") return { text: "Recovery prepared by the built-in planner, because the AI model was unavailable. Review the drafts.", tone: "warn" };
      return { text: "Recovery prepared. Review the drafts before anything is queued.", tone: "" };
    });

  const decide: Decide = (draft, action, body) =>
    act("decide", `api/drafts/${draft.id}`, { action, body }, () => ({
      text: action === "approve" ? "Approved. The message is in the simulated outbox and was not sent." : "Rejected. Nothing was queued.",
      tone: "",
    }));

  const reset = () => act("reset", "api/reset", {}, () => ({ text: "Demo reset. All data in this session is simulated.", tone: "" }));

  async function signOut() {
    setBusy("logout");
    const result = await post("api/logout");
    if (result.ok) {
      window.location.assign(appUrl("login"));
      return;
    }
    setMessage({ text: result.error, tone: "bad" });
    setBusy("");
  }

  if (!state) {
    return (
      <main className="shell message-page">
        {loadError ? (
          <>
            <h1>The dashboard did not load</h1>
            <p role="alert">{loadError}</p>
            <button className="btn primary" onClick={load}>Try again</button>
          </>
        ) : (
          <p role="status" className="tag"><span className="spinner" aria-hidden="true" />Loading your shipments</p>
        )}
      </main>
    );
  }

  const locked = Boolean(busy) || running;
  const mode = state.run?.mode;
  const ai = !state.modelConfigured ? { label: "Built-in planner", tone: "" }
    : mode === "planner-fallback" ? { label: "AI model unavailable", tone: "warn" }
    : mode === "live-model" && state.run?.status === "awaiting_approval" ? { label: "AI model connected", tone: "good" }
    : { label: "AI model set up", tone: "" };
  const outage = state.run?.status === "failed";
  const fujairah = state.recoveries[0]?.routes.find((route) => route.name.startsWith("Fujairah"));
  const mapState: MapState = !fujairah ? "before" : fujairah.workable ? "fujairah" : "withdrawn";

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <div className="shell">
          <Brand />
          <div className="header-info">
            <span className="tag warn">Simulated data</span>
            <span className={`tag ${ai.tone}`}>{ai.label}</span>
            <span className="muted small">{state.session?.label}</span>
            <button className="btn" onClick={signOut} disabled={busy === "logout"}>Sign out</button>
          </div>
        </div>
      </header>

      <main className="shell" id="main">
        <section className="hero" aria-labelledby="disruption-title">
          <div className="hero-copy">
            <span className="tag warn">Open disruption</span>
            <h1 id="disruption-title">{state.disruption?.title}</h1>
            <p className="lead">{state.disruption?.summary}</p>
            <p className="muted small">Based on: {state.disruption?.source}{state.disruption ? `, ${longDate(state.disruption.sourceDate)}` : ""}</p>
            <button className="btn primary large" disabled={locked} onClick={() => runAgent()}>
              {running ? <span className="spinner" aria-hidden="true" /> : null}
              {running ? "Agent is working" : "Run recovery agent"}
            </button>
          </div>
          <div className="hero-map"><RouteMap state={mapState} /></div>
        </section>

        <fieldset className="demo-controls">
          <legend>Demo controls</legend>
          <button className="btn" disabled={locked} onClick={() => runAgent({ replan: true })}>Replay with withdrawn quote</button>
          <button className="btn" disabled={locked} onClick={() => runAgent({ forceOutage: true })}>Simulate AI outage</button>
          <button className="btn" disabled={locked} onClick={reset}>Reset demo</button>
        </fieldset>

        <div aria-live="polite">
          {message || loadError || outage ? (
            <div className={`notice ${loadError ? "bad" : message?.tone ?? "warn"}`} id="status-message">
              <span>{loadError || message?.text || state.run?.summary}</span>
              {outage && !locked ? <button className="btn" onClick={() => runAgent({ recorded: true })}>Play labelled recorded run</button> : null}
            </div>
          ) : null}
        </div>

        <Progress state={state} />
        <Recommendations state={state} />
        <Approvals state={state} locked={locked} decide={decide} />

        <section className="section" aria-labelledby="shipments-title">
          <div className="section-head">
            <h2 id="shipments-title">Shipments</h2>
            <p className="muted">{state.shipments.filter((item) => item.affected).length} of {state.shipments.length} affected by this disruption</p>
          </div>
          <div className="panel">
            <table className="data-table" id="shipments">
              <thead><tr><th>Reference</th><th>Route</th><th>Cargo</th><th>Where it is</th><th>Original arrival</th><th>Status</th></tr></thead>
              <tbody>
                {state.shipments.map((shipment) => {
                  const status = shipmentStatus(shipment.status);
                  return (
                    <tr key={shipment.id}>
                      <td className="lead-cell"><Link href={`/shipments/${shipment.id}`}>{shipment.reference}</Link></td>
                      <td data-label="Route">{shipment.corridor.replace("-", " to ")}</td>
                      <td data-label="Cargo">{shipment.commodity}</td>
                      <td data-label="Where it is">{shipment.currentPort}</td>
                      <td data-label="Original arrival">{longDate(shipment.eta)}</td>
                      <td data-label="Status"><span className={`tag ${status.tone}`}>{status.label}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <Activity state={state} />

        <footer className="site-footer">
          The agent can compare, draft and recommend. It cannot send messages, book freight, make payments or file customs declarations. It does not predict customs clearance time or duty.
        </footer>
      </main>
    </>
  );
}
