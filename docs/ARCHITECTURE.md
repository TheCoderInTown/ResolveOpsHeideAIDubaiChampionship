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

If `AI_API_KEY` is set, the model may choose inspection tools and write an explanation. Cost, date and feasibility numbers still come from the rule engine. If the key is blank, the labelled tool planner runs the same tools.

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

## Integrations

- Optional OpenAI-compatible API through `.env`.
- No live carrier, customs or email integration.
- Public sources are stored as dated citations.

## Failure behaviour

If the AI service is unavailable, the app says so and offers a labelled recorded run. It does not pretend a live model completed the task. A daily request cap limits model calls.
