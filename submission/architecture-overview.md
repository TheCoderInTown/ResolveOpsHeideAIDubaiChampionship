# Architecture overview

Resolve Ops Logistics is one Next.js application with a SQLite database.

The browser talks to server routes. Those routes call the recovery agent. The agent calls a fixed tool list: read disruption, list shipments, match affected shipments, compare routes, check documents and create drafts.

The rule engine decides feasibility. A paused route is rejected. A missing required document is rejected. A discharge-port mismatch is flagged. Costs and days come from stored route records with a source and date.

If an AI key is configured, the model investigates with four read-only tools and explains the result. It cannot change the route, costs or days. Text that names another route or quotes an unknown number is not shown. If the model fails, the built-in planner finishes the recovery and the app says so.

Approval is checked on the server. The simulated outbox stays empty until a signed-in user approves a draft.

Each judge login creates a separate sandbox so two judges can work at once.
