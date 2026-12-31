# Architecture

Status: planned design; update this file as code lands

## Overview

```mermaid
flowchart LR
  UI[Web interface] --> API[Next.js server]
  API --> Agent[Recovery agent]
  Agent --> Tools[Deterministic tools]
  Tools --> DB[(SQLite)]
  Agent --> Model[AI model]
  API --> Approval[Approval gate]
  Approval --> Outbox[Simulated outbox]
```

## Components

- **Web interface:** dashboard, shipment detail, agent workspace, approvals.
- **Agent runtime:** plans the recovery, calls tools, writes explanations.
- **Tools:** shipment lookup, disruption matching, route comparison, document checks, draft creation. No send, book or pay tool.
- **Rule engine:** cost, dates, paused routes and document consistency.
- **Approval gate:** server-side. A draft cannot enter the outbox without an authenticated approval.
- **SQLite:** shipments, documents, quotes, disruptions, agent runs, drafts, approvals, audit events.
- **Sandbox:** each demo or judge session gets its own copy of the synthetic data.

## Agent workflow

1. Receive a disruption or a user request.
2. Load shipments and documents.
3. Match affected shipments.
4. Compare routes with the rule engine.
5. Check documents against the candidate arrival port.
6. Recommend one option with evidence.
7. Create drafts.
8. Stop for human approval.
9. If a later event invalidates the quote, replan.

## Data model

- `sessions`
- `shipments`
- `milestones`
- `documents`
- `route_options`
- `disruptions`
- `agent_runs`
- `tool_calls`
- `drafts`
- `approvals`
- `audit_events`

## Integrations

- Optional AI provider through an API key in `.env`.
- No live carrier, customs or email integration in this version.
- Public sources are stored as dated citations, not scraped live during judging unless later approved.

## Failure behaviour

If the AI service is unavailable, the app says so and can play a labelled recorded run. It must not pretend a live model completed the task.
