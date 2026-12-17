<div align="center">
  <img src="public/icon.svg" width="96" height="96" alt="Burst Logo" />
  <h1>Burst: Tabata &amp; Interval Timer</h1>
  <p>Free offline Tabata and interval timer. Build custom work and rest workouts, drag to reorder, no sign-up required. Your data stays on your device, with optional Google backup.</p>
</div>

---

## Features

- Create and edit workouts with work/rest items, rounds, prepare countdown, round rest, and skip-last-rest options.
- Run workouts with audio cues, vibration, and a progress ring.
- Bottom navigation for Profile, Workouts, and Settings.
- Profile with session stats, adaptive training-volume charts (7 days to 1 year), lifetime totals, body details, target weight, and daily weight tracking.
- Optional Google sign-in to back up and sync workouts, history, measurements, lifetime totals, and deletion markers across devices. Everything still works without an account.
- Delete your account in Profile to erase the Firebase sign-in and all synced cloud data; local device data stays.
- Settings for theme, sound, volume, vibration, and data backup/import.
- Backups include workouts, history, body details, weight entries, lifetime totals, and training preferences.
- Offline-ready PWA with install prompt support.

## Scripts

- `npm run dev` - start dev server
- `npm run build` - typecheck and build
- `npm run preview` - preview production build
- `npm run lint` - run ESLint
- `npm run test` - run Vitest in watch mode
- `npm run test:run` - run Vitest once
- `npm run test:ui` - open Vitest UI
- `npm run test:coverage` - run tests with coverage
- `npm run test:e2e` - run Playwright end-to-end tests
- `npm run test:e2e:ui` - open Playwright UI mode

## Development

```bash
npm install
npm run dev
```

Cloud sync is optional. To enable it, copy `.env.example` to `.env.local`, fill in the
Firebase web app config from the Firebase console, enable Google sign-in and Firestore, and
deploy `firestore.rules`. Without those values the app runs local-only.

## Testing

```bash
npm run test:run
npx tsc -b
```

End-to-end tests use Playwright and run against the Vite dev server:

```bash
npx playwright install chromium
npm run test:e2e
```

Specs live in `e2e/`: `home`, `editor`, `timer`, `history`, `profile`, `settings`, `import`, `privacy`, `terms`. Fixtures in `e2e/fixtures`, shared helpers in `e2e/support`.

## Project structure

- `src/components` - shared UI components
- `src/features` - feature modules (timer, workouts, editor, settings, history, lifetime, profile, auth, sync, backup, theme)
- `src/pages` - route pages
- `src/lib` - helpers (audio, formatting, vibration)
- `src/router.tsx` - TanStack Router (hash history) configuration
- `firestore.rules` - per-user Firestore security rules

## Notes

- Path alias `@/*` maps to `src/*`.
- Data is stored in the browser via Zustand persist (`localStorage`).
- Backup export/import uses JSON files.
- `/#/history` redirects to `/#/profile` for compatibility with older links.
