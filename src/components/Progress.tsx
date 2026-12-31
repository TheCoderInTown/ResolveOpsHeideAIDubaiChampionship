import type { DashboardState } from "@/lib/state";

/** Shows how far the current run has got, worked out from its recorded steps. */
export function Progress({ state }: { state: DashboardState }) {
  const { run, events, drafts, shipments, recoveries } = state;
  const seen = (pattern: RegExp) => events.some((event) => pattern.test(event.title));
  const finished = run?.status === "awaiting_approval";
  const decided = drafts.filter((draft) => draft.status !== "pending").length;
  const affected = shipments.filter((shipment) => shipment.affected).length;
  const routes = recoveries[0]?.routes.length;
  const documents = new Set(recoveries.flatMap((item) => item.recommended.documentsToUpdate.map((title) => `${item.reference} ${title}`))).size;

  const reached = [
    finished || seen(/^Read disruption|read the notice/),
    finished || seen(/^Match affected|looked up affected/),
    finished || seen(/^Compare routes|compared routes/),
    finished || seen(/^Document mismatch|read documents/),
    Boolean(finished && drafts.length && decided === drafts.length),
  ];
  const next = reached.indexOf(false);

  const steps = [
    { name: "Notice", detail: reached[0] ? "Carrier update read" : "Read the carrier update" },
    { name: "Match", detail: reached[1] ? `${affected} of ${shipments.length} shipments affected` : "Find affected shipments" },
    { name: "Compare", detail: finished && routes ? `${routes} routes for each shipment` : "Compare cost, days and risk" },
    { name: "Check", detail: finished ? `${documents} documents need changes` : "Check the documents" },
    { name: "Approve", detail: finished ? `${decided} of ${drafts.length} drafts decided` : "You review every draft" },
  ];

  return (
    <ol className="progress" aria-label="Recovery progress">
      {steps.map((step, index) => {
        const status = run?.status === "failed" ? (index === 0 ? "stopped" : "") : !run ? "" : reached[index] ? "done" : index === next ? "current" : "";
        const label = { done: "Done", current: "In progress", stopped: "Stopped", "": "Not started" }[status];
        return (
          <li key={step.name} className={status} aria-current={status === "current" ? "step" : undefined}>
            <span className="dot" aria-hidden="true">{status === "done" ? "✓" : status === "stopped" ? "!" : index + 1}</span>
            <span>
              <strong>{step.name}<span className="visually-hidden">: {label}.</span></strong>
              <span className="small muted">{status === "stopped" ? "The agent stopped safely" : step.detail}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
