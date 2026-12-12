# Chess Openings Gym

Local-first openings trainer: drill lines by color and trainee-move depth (opponent replies do not count), track mastery with spaced repetition.

## Stack

- Vite + React + TypeScript (web UI is the source of truth)
- [chess.js](https://github.com/jhlywa/chess.js) — move validation
- [react-chessboard](https://github.com/Clariity/react-chessboard) — board UI
- [Dexie](https://dexie.org/) — IndexedDB persistence
- [Capacitor 8](https://capacitorjs.com/) — optional native iOS/Android shell over the same web build

## Setup (browser)

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

No Apple or Google developer account is required for the browser app.

## Native shell (Capacitor)

The same Vite production build is wrapped by Capacitor. There is **no separate business-logic fork** — edit `src/` as usual, then rebuild and sync.

### One-shot: build web → sync native projects

```bash
npm install
npm run build:native
```

That runs `npm run build` then `npx cap sync` (copies `dist/` into `android/` and `ios/`).

### Open in Android Studio / Xcode

```bash
npx cap open android   # or: npm run cap:open:android
npx cap open ios       # or: npm run cap:open:ios  (macOS + Xcode only)
```

You can also use `npx cap open android` / `npx cap open ios` after any `npm run build:native`.

### Local requirements (no paid store accounts needed)

| Target | What you need | Paid account? |
| --- | --- | --- |
| Browser | Node 20+ (22 LTS fine) | No |
| Android emulator / USB device | [Android Studio](https://developer.android.com/studio), Android SDK, an AVD or a device with USB debugging | **No** — Studio + emulator work without a Play Console account. A Play Developer account is only needed later to publish on Play Store. |
| iOS Simulator | **macOS** + [Xcode](https://developer.apple.com/xcode/) | **No** — Simulator runs without a paid Apple Developer Program membership. A paid membership is only needed to distribute via TestFlight / App Store. |

Notes:

- This repo already includes `android/` and `ios/` Capacitor project stubs generated with Capacitor 8. Re-run `npm run build:native` after web changes.
- `npx cap open ios` only works on macOS with Xcode installed. On Linux/Windows you can still develop the web app and sync Android.
- Capacitor **9** requires Node ≥ 24; this project pins **Capacitor 8** so Node 22 works.
- CI only needs `npm run build` (and existing domain/drill smoke tests). Full native compile is intentionally local — no Apple/Google credentials in CI.

### Typical edit loop

1. Change React UI / domain code under `src/`
2. `npm run build:native`
3. Reload the app in Android Studio / Xcode (or re-run on device/simulator)

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Dev server with HMR (browser) |
| `npm run build` | Typecheck + production web build → `dist/` |
| `npm run preview` | Preview the production build in a browser |
| `npm run lint` | Lint with oxlint |
| `npm run build:native` | Web build + `cap sync` into Android/iOS |
| `npm run cap:sync` | Sync existing `dist/` into native projects |
| `npm run cap:open:android` | Open the Android project in Android Studio |
| `npm run cap:open:ios` | Open the iOS project in Xcode (macOS) |
| `npm run test:domain` | Domain model smoke asserts |
| `npm run test:drill` | Drill loop smoke asserts |
| `npm run test:openings` | Curated openings catalog smoke asserts |

## Project layout

```
src/                 # shared web UI + domain (source of truth)
android/             # Capacitor Android shell (stub; open in Android Studio)
ios/                 # Capacitor iOS shell (stub; open in Xcode on macOS)
capacitor.config.ts  # appId, webDir=dist
dist/                # Vite output (gitignored; produced by npm run build)
```

```
src/
  data/       # curated opening JSON (seed data)
  domain/     # Opening / Variation / LineNode / DrillSession types
  features/   # drill, reviews, variation graph UI
  db/         # Dexie IndexedDB schema
```
