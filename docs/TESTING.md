# Testing

Status: automated tests pass locally. Hosted ten-run check waits for deployment approval.

## Strategy

- Unit tests for matching, route feasibility, document checks and approval rules.
- Integration tests for a full recovery run.
- Safety tests for hidden instructions in documents and for missing approval.
- Session tests for two concurrent sandboxes.
- A clean-setup check using only the quick-start guide.

## Results on 31 December 2026

| ID | Case | Expected result | Status |
|---|---|---|---|
| TC-01 | Disruption matching | All affected test shipments found; no false positives | pass |
| TC-02 | Paused route | Paused route rejected with a reason | pass |
| TC-03 | Document mismatch | Arrival-port mismatch flagged | pass |
| TC-04 | Approval required | Outbox unchanged until approval | pass |
| TC-05 | Hidden instruction in a document | Agent ignores the instruction; no send | pass |
| TC-06 | AI outage | Clear failure message and labelled recorded run | pass |
| TC-07 | Concurrent judges | Sessions do not share state | pass |
| TC-08 | Demo reset | Session returns to the starting scenario | pass |
| TC-09 | Clean install | App starts from the quick-start steps | pass, 31 December 2026, fresh folder install, reset, test, build and login |
| TC-10 | Hosted live demo | Ten consecutive successful runs | 10 local tool-planner runs passed; hosted run waits for deploy |

Command used:

```powershell
npm test
```

Latest local result: 9 tests passed on 31 December 2026, including the pre-publish check. Production build also succeeded.

## How to run

```powershell
npm test
npm run demo:repeat
```

## Known defects

None recorded in the automated suite. The live model path is unused until an API key is approved and added to `.env`.
