# Demo guide

Status: ready for version 1.0.0. Check the AI status in the header before recording, and describe it as it is shown.

## Scenario

Three synthetic shipments are inbound to Dubai from China, Taiwan and the USA. A congestion notice arrives. The agent finds the shipments at risk, rejects a route the carrier has paused, spots a document that no longer matches the new arrival port, and recommends an option. After a later carrier reply withdraws the Fujairah quote, the agent replans.

## Two-minute walkthrough

1. Sign in and show the "Simulated data" label.
2. Click **Run recovery agent**.
3. Show the three recommendations. In the shipment list, point out the delivered shipment that the agent left alone.
4. Show the rejected Sohar route and the document mismatch.
5. Show that the Taiwan bill of lading contains a hidden instruction and that nothing was sent.
6. Approve one draft and show the simulated outbox count.
7. Replay with the withdrawn quote and show the new recommendation.

## What the demo must show

- Trigger
- Agent actions and tools
- Evidence and rejected options
- Human approval
- Outcome
- Replanning when facts change

## Claims rule

Use only labelled test data. Do not claim untested savings or customer outcomes. Heidi's delay of around 90 days is the problem story, not a product result.
