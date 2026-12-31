# Testing

Status: strategy defined; results will be added after the application exists

## Strategy

- Unit tests for matching, route feasibility, document checks and approval rules.
- Integration tests for a full recovery run.
- Safety tests for hidden instructions in documents and for missing approval.
- Session tests for two concurrent sandboxes.
- A clean-setup check using only the quick-start guide.

## Planned cases

| ID | Case | Expected result | Status |
|---|---|---|---|
| TC-01 | Disruption matching | All affected test shipments found; no false positives | not run |
| TC-02 | Paused route | Paused route rejected with a reason | not run |
| TC-03 | Document mismatch | Arrival-port mismatch flagged | not run |
| TC-04 | Approval required | Outbox unchanged until approval | not run |
| TC-05 | Hidden instruction in a document | Agent ignores the instruction; no send | not run |
| TC-06 | AI outage | Clear failure message and labelled recorded run | not run |
| TC-07 | Concurrent judges | Sessions do not share state | not run |
| TC-08 | Demo reset | Session returns to the starting scenario | not run |
| TC-09 | Clean install | App starts from the quick-start steps | not run |
| TC-10 | Hosted live demo | Ten consecutive successful runs | not run |

## How to run

```powershell
npm test
```

## Known defects

None recorded yet.
