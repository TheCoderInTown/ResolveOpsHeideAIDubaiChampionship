# Product specification

Status: local MVP implemented.

## Personas

- **Heidi, importer-operator.** Needs to recover delayed inbound shipments without losing control of cost, documents and supplier communication.
- **Judge.** Needs to see a real agent complete a task, with evidence, limits and a working link.
- **Future operations user.** A small importing team that cannot buy an enterprise control tower.

## Problem

Dubai importers currently face unstable inbound routes. A delay can last weeks. The useful response is a workable alternative route, not another status alert. Documents, arrival port and carrier rules can make an attractive route impossible.

Heidi's delay of around 90 days is the starting story. It is not a measured product result.

## Vision

Resolve Ops Logistics watches inbound shipments, detects disruption, and prepares a recovery the importer can approve.

## Implemented features

- Dashboard of shipments, risk and open recoveries
- Shipment timeline and schematic route map
- Agent workspace showing steps, tools and sources
- Document reading and mismatch checks on synthetic files
- Route comparison by cost, arrival range, risk and feasibility
- Draft messages with edit, approve and reject
- Action history
- Demo reset
- Separate sandbox for each judge session
- Labelled recorded-run fallback after an AI outage

## Out of scope for this version

- Real bookings, payments or sent email
- Live carrier tracking
- Customs filing
- Other Resolve Ops products
- Import of a user's own shipment file
- Live public weather or news feed

## User stories

1. As an importer, I can see which shipments are affected by a disruption.
2. As an importer, I can compare recovery routes and see why a route was rejected.
3. As an importer, I can see document problems caused by a change of arrival port.
4. As an importer, I can edit and approve a draft before anything is placed in the simulated outbox.
5. As a judge, I can reset the demo and run it without affecting another session.

## Acceptance criteria

- The agent identifies every affected shipment in the test set and no unaffected ones.
- Every cost, date and rule traces to a tool result or dated source.
- Paused or unworkable routes are never recommended.
- Nothing reaches the outbox without approval, including when a document contains hidden instructions.
- Two judge sessions can run at once without sharing state.
- Simulated data is visibly labelled.
