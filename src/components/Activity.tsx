import type { DashboardState } from "@/lib/state";
import { capital, dubaiTime } from "./format";

const MODE: Record<string, string> = {
  "live-model": "AI model with fixed route rules",
  "planner-fallback": "Built-in planner, because the AI model was unavailable",
  "tool-planner": "Built-in planner, no AI model connected",
  "recorded-run": "Labelled recorded run, not live AI",
};
const WHO: Record<string, string> = { model: "AI model", tool: "Rules", decision: "Rules", replan: "Carrier", approval: "You decide", error: "Safety" };
/** Opened by default because they explain the decision. */
const KEY_STEPS = /^(Reject paused|Document mismatch|Ignored document|Quote invalidated|Built-in planner|AI service|AI suggestion|AI explanation)/;

export function Activity({ state }: { state: DashboardState }) {
  return (
    <section className="section split">
      <div>
        <div className="section-head">
          <h2>Agent workspace</h2>
          {state.run ? <p className="muted">{MODE[state.run.mode] || state.run.mode}</p> : null}
        </div>
        <div className="panel">
          {state.events.length === 0 ? <p className="empty">Every step the agent takes will appear here, with its source.</p> : (
            <ol className="steps">
              {state.events.map((event, index) => (
                <li key={event.id}>
                  <details open={KEY_STEPS.test(event.title) && state.events.findIndex((item) => item.title === event.title) === index}>
                    <summary>
                      <span className="count">{event.step}</span>
                      <span className="step-title">{event.title}</span>
                      {WHO[event.kind] ? <span className={`tag who ${event.kind === "model" ? "good" : ""}`}>{WHO[event.kind]}</span> : null}
                    </summary>
                    <div className="step-body">
                      <p>{event.detail}</p>
                      <p className="muted small">Source: {event.evidence}</p>
                    </div>
                  </details>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
      <div id="history">
        <div className="section-head"><h2>Action history</h2></div>
        <div className="panel">
          {state.audit.length === 0 ? <p className="empty">Agent runs and your decisions will be recorded here.</p> : (
            <ul className="history">
              {state.audit.map((item) => (
                <li key={item.id}>
                  <strong>{capital(item.actor)}</strong>
                  <p>{item.detail}</p>
                  <p className="muted small">{dubaiTime(item.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
