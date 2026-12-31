# Decisions

## D-001 — Umbrella brand and first product

- Date: 2026-12-31
- Decision: Keep Resolve Ops as the umbrella brand. Build Resolve Ops Logistics as the competition product.
- Alternatives: a generic chatbot, a document-only checker, inventory planning, a tracking dashboard.
- Rationale: disruption recovery matches Heidi's experience and the current Gulf routing problem. Document checking supports the recovery decision.
- Approval: approved with the championship entry plan
- Status: active

## D-002 — Category

- Date: 2026-12-31
- Decision: Enter Best Business AI Agent.
- Alternatives: Societal, Personal, Youth.
- Rationale: the customer is an importing business.
- Approval: approved with the plan
- Status: active

## D-003 — Human control

- Date: 2026-12-31
- Decision: the agent may monitor, analyse, draft and recommend. Sending, booking, payment and shipment changes require the importer.
- Rationale: trust and safety are 15% of the score, and logistics actions have real-world cost.
- Approval: approved with the plan
- Status: active

## D-004 — Stack

- Date: 2026-12-31
- Decision: one TypeScript Next.js application with SQLite.
- Alternatives: separate Python agent service, hosted no-code tools, a static mockup.
- Rationale: one runtime is faster to set up on this Windows machine, easier to host, and still supports a real tool-using agent.
- Approval: approved with the plan
- Status: active

## D-005 — Data

- Date: 2026-12-31
- Decision: use labelled synthetic shipments, documents, quotes and disruption events. Cite dated public sources for real-world route conditions. Do not claim live tracking.
- Approval: approved with the plan
- Status: active

## D-006 — Deadline assumption

- Date: 2026-12-31
- Decision: plan to 4 January 2027, 23:59 GST, and confirm in the portal before treating it as final.
- Alternatives: treat 28 December as the close, which would make submission impossible.
- Rationale: the official timeline and participant FAQ support 4 January. The official page also contains a conflicting FAQ answer.
- Approval: working assumption, pending portal check
- Status: confirmed on 31 December 2026 in Howspace, the submission guide and the Awards Platform public page

## D-007 — Git remote

- Date: 2026-12-31
- Decision: keep the repository local until Martin approved a remote. On 31 December 2026 Martin approved publishing to `https://github.com/TheCoderInTown/ResolveOpsHeideAIDubaiChampionship.git` so a deploy agent can clone it.
- Approval: Martin, 31 December 2026
- Status: active. Hosting and spend still need separate approval.

## D-008 — AI model and its limits

- Date: 2026-12-31
- Decision: use `gpt-6-luna` to investigate and explain. Fixed rules decide the route, and a person approves every message.
- Alternatives: `gpt-5.4-nano`, which OpenAI shuts down on 1 April 2027, or no AI model.
- Rationale: judges expect a real AI agent, but costs, days and feasibility must be repeatable.
- Approval: Martin, 31 December 2026
- Status: active. Results with the real model are not measured yet.

## D-009 — Interface

- Date: 2026-12-31
- Decision: a light, responsive interface that matches the pitch deck.
- Alternatives: a dark interface, or both.
- Approval: Martin, 31 December 2026
- Status: active
