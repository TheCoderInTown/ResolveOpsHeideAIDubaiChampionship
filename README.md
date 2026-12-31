# Resolve Ops

Resolve Ops is a modular AI operations platform. The first product, **Resolve Ops Logistics**, is an import-recovery agent for Dubai importers.

When a shipping route is disrupted, the agent finds the affected shipments, compares workable alternatives, checks whether the documents still fit, and prepares a recovery for a person to approve. It does not send messages, book freight or make payments.

This repository is the competition MVP for the Dubai Chamber Create AI Agents Championship. All shipment data in the demo is synthetic and labelled.

## Source

Clone from `https://github.com/TheCoderInTown/ResolveOpsHeideAIDubaiChampionship.git`.

## Quick start

1. Install Node.js 22 or later.
2. Copy `.env.example` to `.env` and set local values.
3. Run:

```powershell
npm install
npm run setup
npm run reset
npm run dev
```

4. Open `http://localhost:3000`.

See [docs/QUICKSTART.md](docs/QUICKSTART.md) for the full setup.

## Documentation

| File | Purpose |
|---|---|
| [AGENTS.md](AGENTS.md) | Instructions for future coding agents |
| [CHANGELOG.md](CHANGELOG.md) | Completed work |
| [docs/COMPETITION_REQUIREMENTS.md](docs/COMPETITION_REQUIREMENTS.md) | Rules, criteria and deliverables |
| [docs/PORTAL_RESEARCH.md](docs/PORTAL_RESEARCH.md) | Portal findings |
| [docs/QUESTIONS_AND_ANSWERS.md](docs/QUESTIONS_AND_ANSWERS.md) | Questions, answers and open items |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Product and architecture decisions |
| [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md) | Product specification |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System design |
| [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) | Build plan and status |
| [docs/TESTING.md](docs/TESTING.md) | Tests and results |
| [docs/SECURITY_AND_PRIVACY.md](docs/SECURITY_AND_PRIVACY.md) | Controls and limitations |
| [docs/QUICKSTART.md](docs/QUICKSTART.md) | Install and run |
| [docs/USER_GUIDE.md](docs/USER_GUIDE.md) | Heidi's operating guide |
| [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md) | Demo script |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Hosting and rollback |
| [docs/SUBMISSION_CHECKLIST.md](docs/SUBMISSION_CHECKLIST.md) | Submission readiness |
| [docs/pdf/handbook.pdf](docs/pdf/handbook.pdf) | Illustrated handbook, 13 chapters |
| [docs/pdf/quickstart.pdf](docs/pdf/quickstart.pdf) | Two-page quick guide |
| [submission/pitch-deck.pptx](submission/pitch-deck.pptx) | Pitch deck, 14 slides with speaker notes. Replaces the earlier HTML and PDF drafts |

## Status

The local application, automated tests, Heidi guides and submission drafts are in place. The source can be cloned from GitHub. Hosting is not live. Heidi still needs to approve spend, record the videos and submit. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for pull-and-deploy steps.
