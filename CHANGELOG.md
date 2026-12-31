# Changelog

## 1.0.0, 2026-12-31

### Added

- Light, responsive interface for phone, tablet and desktop, with progress steps, recommendation cards and live agent steps.
- AI model loop with read-only tools, limits, number checks and automatic fallback to the built-in planner.
- Hosting under a sub-path through `NEXT_PUBLIC_BASE_PATH`, and a health check at `/api/health/`.
- Browser tests (`npm run test:e2e`) and a real-model check (`npm run check:model`).

### Changed

- Default AI model is now `gpt-6-luna`. OpenAI shuts down `gpt-5.4-nano` on 1 April 2027.
- Draft messages read like real letters and list the documents to change.
- Certificates of origin are no longer flagged for a port change, because they do not name a discharge port.
- Next.js updated to 15.5.31. Handbook, quick guide, deck and screenshots updated.

### Fixed

- A draft can no longer be decided twice, and a blank edit is no longer approved as the original text.
- Failed requests are shown on screen.
- Removed a statement about direct calls at Jebel Ali that was not in the cited Maersk update.

### Security

- Published default passwords are refused. Sessions use full random IDs, expire after seven days and end at sign-out.
- Ten failed sign-ins block an address for 15 minutes.

### Removed

- Earlier HTML and PDF drafts of the pitch deck, and the unused `SESSION_SECRET` setting.

## 2026-12-31

### Added

- Local Git repository for Resolve Ops.
- Project brief, README, agent instructions and ignore rules.
- Initial documentation structure for competition research, product, architecture, testing, security, guides and submission.
- Portal research confirming the 4 January 2027, 23:59 GST deadline and the four submission components.
- Resolve Ops Logistics local MVP: synthetic shipments, recovery agent, rule engine, approval gate, judge sandboxes and dashboard.
- Automated acceptance tests, including hidden instructions, AI outage, recorded-run fallback and concurrent judge sessions.
- Heidi quick-start and handbook drafts, pitch deck, demo script and pitch script.
- PowerPoint pitch deck with speaker notes, in the official slide order, built with `npm run deck`.
- Rewritten handbook and two-page quick guide, built with `npm run guides`. Screenshots are refreshed with `npm run screenshots`.
- GitHub remote approved for clone-and-deploy, with Hermes pull instructions in `docs/DEPLOYMENT.md`. Hosting is still not live.
