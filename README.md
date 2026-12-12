# Chess Openings Gym

Local-first openings trainer: drill lines by color and trainee-move depth (opponent replies do not count), track mastery with spaced repetition.

## Stack

- Vite + React + TypeScript
- [chess.js](https://github.com/jhlywa/chess.js) — move validation
- [react-chessboard](https://github.com/Clariity/react-chessboard) — board UI
- [Dexie](https://dexie.org/) — IndexedDB persistence

## Setup

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

## Scripts

| Command           | Description                  |
| ----------------- | ---------------------------- |
| `npm run dev`     | Dev server with HMR          |
| `npm run build`   | Typecheck + production build |
| `npm run preview` | Preview the production build |
| `npm run lint`    | Lint with oxlint             |

## Project layout

```
src/
  data/       # curated opening JSON (seed data)
  domain/     # Opening / Variation / LineNode / DrillSession types
  features/   # drill, reviews, variation graph UI
  db/         # Dexie IndexedDB schema
```

MVP is scaffold-only: home shell with Start drill / Due reviews stubs. Domain model, seeds, and drill loop land in follow-up PRs.
