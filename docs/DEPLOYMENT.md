# Deployment

Status: not deployed

## Current position

The application will be built and tested locally first. Hosting requires separate approval of provider, price and spending cap.

## Planned hosted behaviour

- Persistent storage for SQLite or an equivalent durable store
- Environment variables from `.env.example`
- Judge test credentials
- Usage limits and a hard AI spending cap
- Access kept available through the championship, if Heidi proceeds

## Rollback

Keep the previous local Git tag and database backup before any hosted change.

## Secrets

Do not put production secrets in Git, screenshots or the handbook.
