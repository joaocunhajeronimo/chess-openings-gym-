# Mastery / SRS

SM-2-style spaced repetition per segment/ply (`lineKey` = `variationId:nodePath`).

## API

| Export | Role |
| --- | --- |
| `recordPass(lineKey, opts?)` | Success → longer interval, higher ease |
| `recordFail(lineKey, opts?)` | Fail → reset reps, 1-day interval, lower ease |
| `getDueCount(now?)` | Cards with `dueAt <= now` |
| `getMasterySummary(variationId?)` | Deep vs wide meters |
| `DueReviewsStub` | Optional due-count button |
| `MasteryMeters` | Deep / wide progress bars |

Pass/fail options: `depthReached`, `branchesSeen`, `now`.

Domain helpers live in `src/domain/schedule.ts` and `src/domain/mastery.ts`.
Persistence: Dexie `masteryCards` (see `src/db`).
