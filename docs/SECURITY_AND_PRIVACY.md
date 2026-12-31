# Security and privacy

## Principles

- Collect only what the demo needs.
- Use synthetic shipment data.
- Keep secrets in local environment variables.
- Give the agent the smallest useful set of tools.
- Require a person to approve any outbound draft.

## Agent limits

The agent cannot send, book, pay or file customs declarations. Those actions are absent from its tool list. Approval is checked on the server.

## Document handling

Uploaded or seeded documents are treated as data. Text inside a document cannot grant new permissions or trigger a send. The AI model receives it marked as untrusted and has only read-only tools.

## Credentials

- Portal credentials are typed by Heidi or Martin in the isolated browser.
- Application passwords live in `.env`, which is not committed.
- Judges have a separate password.
- Sign-in is refused if a password is missing, a placeholder or one published in earlier versions.
- Ten failed sign-ins block an address for 15 minutes.
- Session IDs are random, stored in an HTTP-only cookie, limited to the app's path, expire after seven days and are deleted at sign-out.
- The AI key is used only on the server. It is not returned by the health check, shown on screen or logged.

## Data protection

- No real customer shipment files in the default demo.
- Action history records what the agent did and what a person approved.
- Logs must not contain API keys or passwords.

## Known limitations

- This MVP is not a certified customs, sanctions or security product.
- Route and customs notes are decision support, not clearance advice.
- Until HTTPS is enabled, passwords and session cookies travel unencrypted. Use passwords that are used nowhere else, then change them once HTTPS works.
- When the AI model is on, the simulated shipment data is sent to OpenAI. Do not add real customer data without reviewing this.
- The app limits AI requests, not dollars. Enforce a spending limit in the OpenAI account.
