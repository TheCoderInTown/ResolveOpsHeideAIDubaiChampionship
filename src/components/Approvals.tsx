"use client";

import { useEffect, useRef, useState } from "react";
import type { DashboardState } from "@/lib/state";

type Draft = DashboardState["drafts"][number];
export type Decide = (draft: Draft, action: "approve" | "reject", body?: string) => Promise<boolean>;

export function Approvals({ state, locked, decide }: { state: DashboardState; locked: boolean; decide: Decide }) {
  if (state.drafts.length === 0) return null;
  const waiting = state.drafts.filter((draft) => draft.status === "pending").length;
  const groups = state.shipments
    .map((shipment) => ({ shipment, drafts: state.drafts.filter((draft) => draft.shipmentId === shipment.id) }))
    .filter((group) => group.drafts.length);
  return (
    <section className="section" id="approvals" aria-labelledby="approvals-title">
      <div className="section-head">
        <h2 id="approvals-title">Draft communications</h2>
        <p className="muted">{waiting} waiting for you. <strong>{state.queued} queued</strong> in the simulated outbox. Nothing is ever sent.</p>
      </div>
      {groups.map(({ shipment, drafts }) => (
        <article className="panel approval-group" key={shipment.id}>
          <header>
            <h3>{shipment.reference}</h3>
            <span className="muted small">{shipment.corridor.replace("-", " to ")}</span>
          </header>
          <div className="drafts">
            {drafts.map((draft) => <DraftCard key={draft.id} draft={draft} locked={locked} decide={decide} />)}
          </div>
        </article>
      ))}
    </section>
  );
}

function DraftCard({ draft, locked, decide }: { draft: Draft; locked: boolean; decide: Decide }) {
  const [body, setBody] = useState(draft.body);
  const [saving, setSaving] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const decidedHere = useRef(false);
  const pending = draft.status === "pending";

  // The buttons disappear after a decision, so keep keyboard focus on the card.
  useEffect(() => {
    if (!pending && decidedHere.current) card.current?.focus();
  }, [pending]);

  async function choose(action: "approve" | "reject") {
    setSaving(true);
    decidedHere.current = await decide(draft, action, action === "approve" ? body : undefined);
    setSaving(false);
  }

  const label = `Message to the ${draft.audience.toLowerCase()}: ${draft.subject}`;
  return (
    <div className="draft" ref={card} tabIndex={-1} role="group" aria-label={label}>
      <div className="draft-head">
        <strong>To the {draft.audience.toLowerCase()}</strong>
        {pending ? <span className="tag warn">Waiting for you</span> : <span className={`tag ${draft.status === "approved" ? "good" : ""}`}>{draft.status === "approved" ? "Approved" : "Rejected"}</span>}
      </div>
      <p className="muted">{draft.subject}</p>
      {pending ? (
        <>
          <textarea aria-label={label} rows={11} value={body} maxLength={5000} onChange={(event) => setBody(event.target.value)} disabled={saving} />
          <div className="actions">
            <button className="btn primary" disabled={locked || saving || !body.trim()} onClick={() => choose("approve")}>Approve to simulated outbox</button>
            <button className="btn danger" disabled={locked || saving} onClick={() => choose("reject")}>Reject</button>
          </div>
        </>
      ) : (
        <p className="sent-body">{draft.body}</p>
      )}
    </div>
  );
}
