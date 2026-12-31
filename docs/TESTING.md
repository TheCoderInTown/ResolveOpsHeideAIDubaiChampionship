# Testing

Results for version 1.0.0, 31 December 2026, on Windows with Node.js 26.15.1. All data is simulated.

| Check | Command | Result |
|---|---|---|
| Unit and integration tests | `npm test` | 30 of 30 passed |
| Browser tests at `/` and `/resolveops/` | `npm run test:e2e` | 80 of 80 checks passed |
| Repeated recovery | `npm run demo:repeat` | 10 of 10 runs passed, built-in planner |
| Type check and lint | `npx tsc --noEmit`, `npm run lint` | passed |
| Production build | `npm run build` | passed, as part of the browser tests |
| Real AI model | `npm run check:model -- 5` | **not completed**, see below |

## What is covered

- Affected shipments are found, and the delivered one is ignored.
- Paused routes are rejected, and mismatched documents are listed.
- Nothing enters the outbox without approval. Each draft can be decided once.
- Hidden instructions in documents are ignored.
- Published and placeholder passwords, expired sessions and repeated failed sign-ins are refused.
- Judges cannot see or decide each other's drafts.
- The AI model gets read-only tools only. It cannot override the route rules, and text with an untraceable number is withheld.
- The built-in planner finishes when the AI model times out, errors, answers badly, never finishes or reaches a limit.
- Every main page fits 360, 768, 1024 and 1440 px, with no sideways scrolling, script errors or missing files. Buttons and fields are at least 44 px high.

The AI tests use a fake AI service in `tests/fake-model.ts`, so they are free and repeatable.

## Real AI model

On 31 December 2026, OpenAI accepted the project's key and confirmed access to `gpt-6-luna`, but refused to generate text because the account had no credit. The app switched to the built-in planner as designed. No quality, speed or cost result is claimed for the real model.

After adding credit, run `npm run check:model -- 5`. It checks that every run recommends the same routes as the rules, ignores the planted instruction and leaves the outbox empty. It also reports time and cost.

## Known issue

`npm audit` lists `image-size`, used by `pptxgenjs` to build the pitch deck. It is a development tool that only reads this project's own images and does not run on the website.
