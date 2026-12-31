# User guide for Heidi

This guide describes the working local application. All shipments, quotes and documents in the demo are simulated.

## Open the workspace

1. Start the app with the quick-start guide.
2. Open `http://localhost:3000`.
3. Sign in with the demo username and password from `.env`.

The banner says the data is simulated. The sandbox name shows whether you are in Heidi's demo or a judge session.

## What you will see

- The open disruption, with its source and date.
- Three affected inbound shipments and one delivered control shipment.
- A schematic Gulf map. It is not live tracking.
- The agent workspace, recommendations, drafts and action history.

## Run a recovery

1. Click **Run recovery agent**.
2. Watch the workspace. The agent reads the notice, matches shipments, compares routes, checks documents and writes drafts.
3. Confirm that the Sohar landbridge is rejected because the carrier paused it.
4. Confirm that documents naming Jebel Ali are flagged when the candidate route discharges elsewhere.
5. Confirm that nothing is queued until you approve a draft.

## Review a shipment

Click a shipment reference. You will see:

- The timeline, including the blocked Gulf arrival.
- The simulated documents.
- The route comparison: cost, days, risk and whether the route is workable.

## Approve, edit or reject

Each draft can be edited in the text box.

- **Approve to simulated outbox** queues that draft in this sandbox only. Nothing is emailed.
- **Reject** leaves the outbox unchanged.

The action history records the agent run and your decision.

## Replan

Click **Replay with withdrawn quote**. The Fujairah option is withdrawn and the agent compares routes again. Review the new recommendation before approving.

## If the AI service fails

Click **Simulate AI outage** to see the failure path. The app does not invent a recovery. Click **Play labelled recorded run** to replay the same tools with a clear recorded-run label.

## Reset and sign out

- **Reset demo** restores this sandbox to the starting scenario.
- **Sign out** returns to the login page.

## What the agent will not do

It will not send a message, book freight, make a payment or file a customs declaration. Customs notes separate confirmed published guidance from uncertain outcomes.
