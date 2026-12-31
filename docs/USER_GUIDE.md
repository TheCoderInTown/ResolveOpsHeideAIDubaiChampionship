# User guide for Heidi

All shipments, quotes and documents are simulated. The illustrated version is [pdf/handbook.pdf](pdf/handbook.pdf).

## Sign in

Open the web address you were given, or `http://localhost:3000` on your own computer. Enter the demo username and password. Each sign-in starts a fresh sandbox, which is removed when you sign out or after seven days.

## The dashboard

- **Header:** simulated-data label, AI status and sign out.
- **Open disruption:** the notice, its source, a diagram of the ports and the **Run recovery agent** button.
- **Demo controls:** withdrawn quote, AI outage and reset.
- **Progress:** Notice, Match, Compare, Check and Approve.
- **Recommendations** and **Draft communications:** appear after a run.
- **Shipments, Agent workspace and Action history:** the supporting detail.

| AI status | Meaning |
|---|---|
| Built-in planner | No AI model is set up. Fixed rules do the work |
| AI model set up | A key is set, but the model has not been used in this sandbox yet |
| AI model connected | The AI model completed the last run |
| AI model unavailable | The AI model failed, so the built-in planner finished the run |

## Run a recovery

1. Click **Run recovery agent**. With an AI model it can take up to about 45 seconds. Steps appear as they happen.
2. Read the recommendation for each shipment: days, cost, risk, documents to change and rejected routes.
3. Open **Compare all 5 routes** for the full ranking.
4. In **Agent workspace**, open any step to see its detail and source.

You should see three affected shipments, Fujairah recommended for each, the Sohar landbridge rejected and nothing queued.

## Approve, edit or reject

Edit the message in the box if you want, then click **Approve to simulated outbox** or **Reject**. Each draft can be decided once. Nothing is emailed. The action history records every decision in Dubai time.

## Replan

Click **Replay with withdrawn quote**. Fujairah is no longer available, so the agent recommends waiting at the current gateway: 24 days, USD 1,800, high risk. Click **Reset demo** to bring Fujairah back.

## If the AI service fails

- During a real run, the built-in planner finishes the recovery and the app says so.
- **Simulate AI outage** shows the agent stopping without inventing a recovery. **Play labelled recorded run** then replays the same tools and rules. It is not live AI.

## What the agent will not do

It cannot send a message, book freight, make a payment or file a customs declaration. It does not predict clearance time or duty.
