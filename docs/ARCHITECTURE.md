# Architecture

Status: implemented for the local championship MVP.

## Overview

```mermaid
flowchart LR
  UI[Web interface] --> API[Next.js server]
  API --> Agent[Recovery agent]
  Agent --> Tools[Deterministic tools]
  Tools --> DB[(SQLite)]
  Agent --> Model[Optional AI model]
  API --> Approval[Approval gate]
  Approval --> Outbox[Simulated outbox]
```

## Components

- **Web interface:** dashboard, shipment detail, agent workspace, approvals, action history.
- **Agent runtime:** reads the disruption, calls tools, writes explanations, stops for approval.
- **Tools:** shipment lookup, disruption matching, route comparison, document checks, draft creation. No send, book or pay tool.
- **Rule engine:** cost, dates, paused routes and document consistency.
- **Approval gate:** server-side. A draft cannot enter the outbox without an authenticated approval.
- **SQLite:** sessions, shipments, documents, quotes, disruptions, agent runs, drafts, outbox, audit events and usage counters.
- **Sandbox:** each demo or judge login gets its own copy of the synthetic data.

## Agent workflow

1. Receive a disruption trigger.
2. Load shipments and documents.
3. Match affected shipments.
4. Compare routes with the rule engine.
5. Check documents against the candidate arrival port.
6. Recommend one option with evidence.
7. Create drafts.
8. Stop for human approval.
9. If a later event invalidates the quote, replan.

## AI model

If `AI_API_KEY` is set, `src/lib/model.ts` runs a tool-calling loop before the rules run:

- Up to 6 rounds, 20 seconds per call and 45 seconds in total.
- Four read-only tools: disruption, affected shipments, routes and documents. Document text is marked as untrusted.
- The model returns a summary and an explanation for each shipment.

The rule engine then does its own full pass and creates the drafts. An explanation is shown only if it names the same route as the rules and every number in it appears in a tool result. If the model fails or reaches a limit, the built-in planner finishes and the run is labelled `planner-fallback`. If the key is blank, the built-in planner runs alone.

## Data model

- `sessions`
- `shipments`
- `milestones`
- `documents`
- `route_options`
- `disruptions`
- `agent_runs`
- `agent_events`
- `drafts`
- `outbox`
- `recommendations`
- `audit_events`
- `usage_counters`
- `session_usage`
- `login_failures`

## Integrations

- Optional OpenAI-compatible API through `.env`.
- No live carrier, customs or email integration.
- Public sources are stored as dated citations.

## Failure behaviour

If the AI model fails during a run, the built-in planner finishes and the app says so. **Simulate AI outage** shows a full stop with no recovery, followed by a labelled recorded run. A run that is interrupted, for example by a restart, is marked as failed after two minutes. Requests are limited to 200 a day and 30 per sandbox by default.

## Paths

`NEXT_PUBLIC_BASE_PATH` sets the sub-path at build time. Browser requests use `appUrl()` in `src/lib/paths.ts`. Next.js links and redirects add the path themselves.
