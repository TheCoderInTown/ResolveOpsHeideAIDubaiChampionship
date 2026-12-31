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

Uploaded or seeded documents are treated as data. Text inside a document cannot grant new permissions or trigger a send.

## Credentials

- Portal credentials are typed by Heidi or Martin in the isolated browser.
- Application passwords live in `.env`, which is not committed.
- Judge access, if hosted, uses separate test credentials.

## Data protection

- No real customer shipment files in the default demo.
- Action history records what the agent did and what a person approved.
- Logs must not contain API keys or passwords.

## Known limitations

- This MVP is not a certified customs, sanctions or security product.
- Route and customs notes are decision support, not clearance advice.
- A hosted demo depends on the chosen AI provider and spending cap.
- Local demo passwords live in `.env` and must be replaced before any hosted use.
- If hosted passwords are missing, the app falls back to built-in demo defaults. Set unique hosted values.
- A daily AI request cap is stored in `usage_counters`.
