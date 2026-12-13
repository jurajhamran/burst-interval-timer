# Burst — Project Knowledge

Read this before changing code. It describes what the app is, how it is built, and the
invariants that will break things if you ignore them.

---

## 1. What this is

**Burst: Tabata & Interval Timer** — a free, offline-first interval training timer that
runs entirely in the browser as an installable PWA.

- Package name: `tabata-timer-pwa` (internal), product name: `Burst`
- Production URL: `https://burst.jurajhamran.com`
- Local-first: every feature works without an account and all user data lives in
  `localStorage`. An **optional** Google sign-in adds Firestore backup/sync; there is no
  other backend, no analytics, and no server-side account system.
- Target form factor: phone first, usable on desktop (wider layout at `md:`).
- Core loop: build a workout of work/rest items -> run it with audio/vibration cues ->
  the finished session is appended to History.

The product promise is "your data stays on your device" by default. Cloud sync is opt-in
and never required; signed-out users keep the full app.

---

## 2. Tech stack

| Area | Choice |
| --- | --- |
| Language | TypeScript 5.9, `strict`, `noUnusedLocals`, `verbatimModuleSyntax` |
| UI | React 19.2 (function components, no classes) |
| Build | Vite 7 + `@vitejs/plugin-react` |
| Styling | Tailwind CSS 4 via `@tailwindcss/vite`, CSS-first config in `src/index.css` |
| Components | shadcn/ui, style `base-nova`, built on **Base UI** (`@base-ui/react`), not Radix |
| Icons | `lucide-react` |
| Routing | TanStack Router 1.x, **hash history** |
| State | Zustand 5 + `persist` middleware (localStorage) |
| Validation | Zod 4 (schemas double as types) |
| Forms | React Hook Form 7 + `@hookform/resolvers/zod` |
| Drag & drop | `@dnd-kit/core` + `@dnd-kit/sortable` |
| Charts | Recharts 3 (lazy-loaded, History/Profile only) |
| Cloud (optional) | Firebase 13 - Auth (Google popup) + Firestore (persistent cache) |
| Effects | `canvas-confetti`, Web Audio API, Vibration API, Screen Wake Lock |
| PWA | `vite-plugin-pwa` (Workbox), `virtual:pwa-register/react` |
| Unit tests | Vitest 5, **node environment** (no DOM) |
| E2E tests | Playwright, Chromium only |
| Lint | ESLint 9 flat config, typescript-eslint, react-hooks, react-refresh |

`cn()` comes from the `cn` npm package (not `clsx` + `tailwind-merge`), re-exported by
`src/lib/utils.ts`. Use it for conditional classes.

---

## 3. Commands

```bash
npm install
cp .env.example .env.local   # fill Firebase web config (optional; app works without)
npm run dev            # Vite dev server (default :5173)

npm run build          # tsc -b && vite build
npm run preview        # serve dist/
npm run lint           # eslint .

npm run test           # Vitest watch
npm run test:run       # Vitest once
npm run test:ui        # Vitest UI
npm run test:coverage  # v8 coverage

npx playwright install chromium   # once per machine
npm run test:e2e                  # Playwright, dev server on :4173
npm run test:e2e:ui               # Playwright UI mode
```

**Definition of done** (run all, in this order):

```bash
npx tsc -b --pretty false
npm run lint
npm run test:run
npm run test:e2e
npm run build
```

`tsc -b` is a project-references build and typechecks app, Vite config, **and** the E2E
suite. A green `npm run test:run` alone is not enough.

---

## 4. Repository layout

```
.
├─ index.html                 app shell, meta/OG tags, pre-React theme bootstrap script
├─ vite.config.ts             React + Tailwind + PWA plugins, Vitest config, @ alias
├─ components.json            shadcn config (base-nova, baseColor neutral, css vars)
├─ eslint.config.js           flat config + ignores for generated dirs
├─ pwa-assets.config.ts       icon/asset preset generated from public/icon.svg
├─ firestore.rules            per-user Firestore access rules (deploy in Firebase console)
├─ playwright.config.ts       testDir ./e2e, baseURL http://localhost:4173
├─ tsconfig.json              solution file -> app / node / e2e
├─ tsconfig.app.json          src/**
├─ tsconfig.node.json         vite.config.ts
├─ tsconfig.e2e.json          e2e/** + playwright.config.ts
├─ opencode.json              shadcn MCP server config
├─ public/                    icon.svg, og-image.png
├─ e2e/                       Playwright specs (see section 8)
└─ src/
   ├─ main.tsx                React root: RouterProvider + Toaster
   ├─ router.tsx              all routes, hash history
   ├─ index.css               design tokens, @theme mapping, timer layout CSS
   ├─ schemas.ts              barrel re-exporting all domain schemas
   ├─ pages/                  thin route components (Home, Profile, Editor, Import, Run, Settings)
   ├─ components/
   │  ├─ layout/              PageContainer, PageHeader, TabsLayout, AppNav
   │  └─ ui/                  shadcn primitives + custom (DurationInput, OverflowMenu,
   │                          ConfirmDialog, Button, card, tabs, collapsible, dialog,
   │                          alert-dialog, switch, slider, input, label, badge, separator,
   │                          toast, avatar)
   ├─ features/               feature modules, each owns its state + UI
   │  ├─ workouts/            store, config, types, copyName, share, WorkoutCard,
   │  │                       WorkoutPreviewModal, ShareWorkoutDialog,
   │  │                       ImportWorkoutScreen
   │  ├─ editor/              EditorScreen, SortableItemList/Row
   │  ├─ timer/               engine, store, cues, confetti, finishMessages, phaseIcons,
   │  │                       components/, hooks/
   │  ├─ history/             store, stats, charts, types, components/HistoryCharts,
   │  │                       TrainingSnapshot, TrainingSection, HistoryList
   │  ├─ lifetime/            store (device counters), stats (totals/merge), types
   │  ├─ profile/             store, config, measurements, age, signInPrompt, account, types,
   │  │                       components/ (ProfileHero, ProfileAvatar, AccountDetailsScreen,
   │  │                       BodySection, BodyDetailsCard, BmiIndicator, WeightCard,
   │  │                       WeightTrend, MeasurementsScreen), hooks/useSignInPrompt
   │  ├─ auth/                firebaseClient (lazy init), store, useAuthListener
   │  ├─ sync/                engine, firestore, merge, diff, tombstones,
   │  │                       tombstoneStore, store
   │  ├─ settings/            store, types, SettingsScreen
   │  ├─ backup/              backup, io, lastBackup, types
   │  ├─ theme/               store, applyTheme, ThemeSwitcher, hooks/useThemeSync
   │  └─ toast/               store wrapper over components/ui/toast + Toaster
   ├─ hooks/                  useDocumentTitle, usePwaInstall
   ├─ lib/                    audio, vibrate, format, app (name/url), utils, schemas
   ├─ pwa/                    pwaInstall, InstallButton, PWABadge, installStrings
   └─ __tests__/              Vitest specs, mirrors feature folders + factories.ts
```

There is **no** `src/app` directory; pages live in `src/pages` and routes are declared in
`src/router.tsx`.

### Naming conventions

- Components: `PascalCase.tsx`. Hooks: `useThing.ts`. Everything else: `camelCase.ts`.
- shadcn primitives keep their generated lowercase names (`dialog.tsx`, `switch.tsx`).
- Feature folders are singular and domain-named (`timer`, not `TimerFeature`).
- Every persisted domain has `types/schemas.ts` (Zod source of truth), plus
  `types/schema.ts` and `types/types.ts` that just re-export it. Import from
  `.../types/types` in app code.

---

## 5. Architecture

### 5.1 Routing

Hash history (`createHashHistory`), so every URL looks like `/#/profile`. This keeps
static hosting simple and deep links working without server rewrites.

| Path | Parent | Component | Notes |
| --- | --- | --- | --- |
| `/` | tabs | `HomePage` | workout list, preview modal |
| `/profile` | tabs | `ProfilePage` | identity, training snapshot, body, training tabs |
| `/profile/measurements` | tabs | `MeasurementsPage` | all weight entries, edit/delete, back link to profile |
| `/profile/details` | tabs | `AccountDetailsPage` | account identity, sync status, delete account, back link to profile |
| `/history` | tabs | — | `beforeLoad` redirects to `/profile` (legacy links) |
| `/settings` | tabs | `SettingsPage` | install, theme, sound, vibration, data |
| `/privacy` | tabs | `PrivacyPage` | privacy policy, back link to settings |
| `/terms` | tabs | `TermsPage` | terms of service, back link to settings |
| `/workout/new` | tabs | `EditorPage` | new workout |
| `/workout/$id` | tabs | `EditorPage` | edit; unknown id redirects home |
| `/import` | tabs | `ImportWorkoutPage` | shared-workout link (`?d=<token>`); invalid tokens render an error state |
| `/run/$id` | root | `RunPage` | fullscreen, **no nav**, blocks exit |
| `*` | root | redirect | `beforeLoad` -> `/` |

`TabsLayout` renders a scrollable `<main>` plus `AppNav`. `RunPage` is a child of the root
route, so the timer takes over the whole screen without the tab bar.

`AppNav` is Profile / Workouts / Settings in that order (the `order-1/2/3` classes match the
array order). The nav always shows the tab icons, even when signed in; the Google avatar is
only shown on the Profile page. History no longer
has its own tab: the snapshot, charts and grouped session list live inside Profile, with
charts and sessions separated into the Training Overview/Sessions tabs.

### 5.2 Domain model

```ts
Workout {
  id: string                     // crypto.randomUUID()
  name: string                   // trimmed, 1..50 chars
  rounds: number                 // 1..99
  items: SessionItem[]           // min 1
  prepare: { enabled, duration }          // default { true, 5 }
  roundRest: { enabled, duration }        // default { false, 30 }
  skipLastRest: boolean                   // default true
  updatedAt?: number             // epoch ms of the last local mutation (sync only)
}

SessionItem {
  id: string
  type: "work" | "rest"
  label: string                  // work: trimmed 1..60; rest: always "Rest"
  duration: number               // seconds, int 5..3600
}

HistoryEntry {
  id: string
  workoutId: string
  workoutName: string            // snapshot, not a join
  completedAt: number            // epoch ms
  durationSeconds: number        // > 0
  rounds: number                 // >= 1
}

UserProfile {
  displayName, email, photoURL   // filled from the Google account, nullable
  heightCm: number | null        // 50..250, stored metric
  gender: "male" | "female" | "other" | "prefer_not_to_say" | null
  dateOfBirth: string | null     // local calendar day, padded YYYY-MM-DD; age is derived
  targetWeightKg: number | null  // 20..400, stored metric; optional goal destination
  goal: "cut" | "maintain" | "bulk" | null // weight-progress lens; null = unset
  units: "metric" | "imperial"   // display preference only; data stays kg/cm
  updatedAt: number              // conflict resolution for cloud sync
}

WeightEntry {
  date: string                   // local day, padded YYYY-MM-DD (also the Firestore doc id)
  weightKg: number               // 20..400, always metric
  updatedAt: number
}

LifetimeRecord {
  id: string                     // device id, or "migrated-history" for the history seed
  sessions: number               // monotonic counter
  seconds: number                // monotonic counter (planned seconds)
  updatedAt: number
}
```

Profile limits live in `features/profile/config.ts` (`PROFILE_LIMITS`). Units are a display
preference: weight is always stored in kilograms and height in centimetres, and the profile
UI converts on read/write.

Zod schemas in `features/*/types/schemas.ts` are the single source of truth; TypeScript
types are `z.infer` of them. Each store exposes a `normalizeX(raw)` helper that
`safeParse`s untrusted input (used by persistence migration and backup import).

**Limits live in `features/workouts/config.ts`** (`WORKOUT_LIMITS`): workout name 1–50,
exercise name 1–60, rounds 1–99, item duration 5–3600, prepare 1–60, round rest 1–300.
The schemas and the editor inputs both read that object, so the editor can never produce a
workout the import path would reject. Imported workouts outside the limits are skipped
(counted in `parseBackup().skipped`); copy/import suffixes are truncated to fit the name
limit. Rest is a fixed phase: `SessionItemSchema` rewrites rest labels to `"Rest"`,
`buildPhases` enforces it again at display time, and the editor renders a static "Rest"
instead of an input.

### 5.3 Persistence

All stores use Zustand `persist` with `localStorage`. Storage keys keep the legacy
`tabata-` prefix even though the product is named Burst.

| Key | Store | Version | Contents |
| --- | --- | --- | --- |
| `tabata-workouts` | `useWorkoutsStore` | 5 | `{ state: { workouts }, version: 5 }` |
| `tabata-history` | `useHistoryStore` | 1 | `{ state: { entries }, version: 1 }` |
| `tabata-lifetime` | `useLifetimeStore` | 1 | `{ state: { deviceId, devices }, version: 1 }` |
| `tabata-tombstones` | `useTombstoneStore` | 1 | `{ state: { records }, version: 1 }`; deletion markers |
| `tabata-settings` | `useSettingsStore` | 1 | sound, volume, vibration, confetti, lastBackupAt |
| `tabata-theme` | `useThemeStore` | 0 (implicit) | `{ state: { theme } }` |
| `tabata-profile` | `useProfileStore` | 2 | `{ state: { profile, measurements }, version: 2 }` |
| `tabata-signin-prompt-at` | none (raw `localStorage`) | — | epoch ms of the last sign-in nudge |

- The timer store is **not** persisted. Refreshing mid-workout loses the session. This is
  intentional; "resume interrupted session" was explicitly declined.
- `tabata-workouts` has a `migrate` function that clamps legacy out-of-range values
  (name/label length, durations, fixed rest labels) and then re-validates every workout
  through `normalizeWorkout`, dropping anything still invalid. When migrating from a version
  older than 5 it also merges any missing starter workouts into a non-empty library (an
  intentionally emptied library stays empty). Zustand only calls `migrate` when the stored
  version differs, so a corrupt payload at the current version is not re-normalized.
- `tabata-theme` is read by an inline script in `index.html` **before React mounts** to
  avoid a light/dark flash. If you rename the key or change its shape, update that script
  (it does `JSON.parse(raw).state.theme`).
- Settings defaults: `soundEnabled: true`, `countdownSoundEnabled: true`, `volume: 0.8`,
  `vibrationEnabled: true`, `confettiEnabled: true`, `lastBackupAt: null`.
- History is capped at **1000 entries** in both `addEntry` and `addEntries`. Stats and
  charts derive from that array, so chart "total time" is the last-1000 window. Lifetime
  totals live in `tabata-lifetime` instead (see 5.10) and survive both the cap and
  `clearHistory()`.
- `updatedAt` on workouts is optional so pre-sync payloads still parse; mutations stamp
  `Date.now()` and sync treats a missing value as `0`.

### 5.4 Timer engine

`features/timer/engine.ts` is pure and synchronous:

- `buildPhases(workout)` expands rounds x items into a flat `Phase[]`:
  optional `prepare`, then each round's items, then optional `round-rest` between rounds
  (never after the last round), then drops a trailing rest/round-rest when `skipLastRest`.
- `getTotalSeconds(workout)` sums phase durations.

`features/timer/store.ts` holds runtime state: `phases`, `index`, `running`, `finished`,
`endsAt`, `remainingMs`. Key behaviours:

- Time is tracked as an absolute `endsAt` timestamp, not by decrementing. `tick()` recomputes
  `endsAt - Date.now()`, so background throttling and tab suspension self-correct.
- If more than one phase elapsed (e.g. app was backgrounded), `tick()` walks forward and
  skips fully consumed phases instead of firing them late.
- `toggle()` pauses by storing `remainingMs` and resumes by recomputing `endsAt`.
- `previous()` / `skip()` restart the target phase at full duration.
- `useTimerLoop()` ticks every 100 ms while running and immediately on `visibilitychange`.
- `RunPage` resets the store to its initial state on unmount via
  `useTimerStore.setState(useTimerStore.getInitialState())`.

Effects live in `TimerScreen`, not the store: phase-start beep, countdown beeps at 3/2/1,
finish triple beep, screen-reader announcements, focus move to the finish heading.

`TimerScreen` layout contract: the progress ring contains **only the countdown**. The current
exercise sits below the ring (phase icon above the label, then `Next: …`), so user-authored
labels never have to fit inside a circle. The header keeps the workout name, round indicator
and session time. Playback is three controls (previous / play-pause / next); leaving the
session is a 44px `X` button pinned to the screen's top-right corner (`aria-label="Stop
workout"`) and routed through the same `useBlocker` confirmation as any other exit. The
countdown is sized with a container query on `.timer-ring`.

`useWakeLock()` requests a screen wake lock while running and re-requests on visibility
change. Audio needs a user gesture: `unlockAudio()` is called from the Start button and the
settings "Test" button. `beep()` and `vibrate()` read the settings store imperatively and
respect the sound/vibration toggles.

Cues are a soft sine tone with a short 8 ms hold at full level before the exponential fade;
that brief sustain is the only loudness boost over the original fade (`src/lib/audio.ts`).
The slider still cannot exceed the device's media volume, and a zero volume skips playback
entirely.

### 5.5 Finishing a workout

`RunPage` logs history exactly once:

```ts
if (finished && !loggedRef.current && workout) {
  addEntry({ id: crypto.randomUUID(), workoutId, workoutName, completedAt: Date.now(),
             durationSeconds: getTotalSeconds(workout), rounds: workout.rounds });
}
```

It also blocks navigation while `!finished` via `useBlocker` and shows a "Stop workout?"
confirmation. `durationSeconds` is the **planned** total, not elapsed wall-clock time.

### 5.6 History stats and charts

`features/history/stats.ts` (pure, unit-tested):

- `dayKey(ts)` -> local calendar key (exported; shared with charts). Note: uses 0-based
  month, so November 4 is `"2026-10-4"`. Keys are only compared, never displayed.
- `getStats(entries, now)` -> sessions, total seconds, current day streak (today or
  yesterday must be active, otherwise streak is 0).
- `groupByDay(entries, now)` -> groups labelled Today / Yesterday / weekday+date.

`features/history/charts.ts` (pure, unit-tested):

- `getVolume(entries, range, now)` -> `{ points, granularity, rangeLabel, rangeTitle,
  comparisonLabel }`, **zero-filled**, oldest first. `range` is `7 | 14 | 30 | 90 | 365`
  (days). Buckets are built by incrementing a `Date` with `setDate`, which is DST-safe. The
  bucket size follows the range: `day` up to 14 days, `week` up to 90, and calendar `month`
  for 365. Tick labels are weekday for 7 days, `Mon D` for daily/weekly ranges, and the short
  month name for the year view. The oldest weekly bucket starts at the window edge, so a
  partial first/last bucket is normal.
- `getWorkoutBreakdown(entries, limit = 5)` -> grouped by workout name, sorted by seconds
  then sessions, remainder folded into one `"Other"` slice. Derived from the capped history
  window, so the card is labelled **History**, not "All time"; independent of the volume
  range. True all-time totals come from `tabata-lifetime`.
- `getRangeDelta(entries, days, now)` -> the last `days` days vs the `days` before them,
  matching the selected range. The current/previous windows are always equal length. Every
  range shows a comparison (7/14/30 days, 3/12 months).

`features/history/components/HistoryCharts.tsx` renders both charts with Recharts and is
**lazy-loaded** from `TrainingSection` (used by `ProfilePage`) so the library stays out of
the entry chunk:

```tsx
const HistoryCharts = lazy(() => import("@/features/history/components/HistoryCharts"));
```

Build output confirms a separate `HistoryCharts-*.js` chunk (~419 kB raw / ~121 kB gzip).
`WeightDatePicker` is lazy-loaded the same way, so `react-day-picker`/`date-fns` stay in a
separate ~96 kB raw (~30 kB gzip) chunk.

Chart rendering rules that matter:

- Bars use `fill="var(--color-work)"`, axis text `var(--color-muted-foreground)`, axis line
  `var(--color-line)`. CSS variables work inside SVG, so light/dark need no JS.
- `isAnimationActive={false}` keeps E2E deterministic.
- **Recharts does not render a rectangle for a zero value.** E2E assertions on bar counts
  depend on this.
- `ResponsiveContainer` needs a parent with explicit height and `min-w-0`.
- Custom `<CategoryTick>` renders a plain SVG `<text>`; using the default YAxis tick wraps
  long workout names onto two lines.
- Each chart is a `<section aria-label="...">` (maps to `role="region"`) containing a
  `<figure>` with an `sr-only` `<figcaption>` that summarizes the data for screen readers.
- The volume card header has a `RangeMenu` dropdown (`7d` / `14d` / `30d` / `3m` / `1y`),
  defaulting to 7 days. Items are `role="menuitemradio"`; E2E selects them by name, not by
  index.
- Tooltips use `formatDurationLong` from `lib/format`: `m:ss` under an hour and `h m` form
  above it, so a long bucket reads `1h 34m` instead of `94:30`.
- When the selected range has no sessions, the chart is replaced by a short text message
  rather than an empty plot.
- Chart data is derived from `HistoryEntry` only, so no per-phase/intensity analysis is
  possible without a schema change.

### 5.7 Backup and import

`features/backup/backup.ts` is pure:

- `buildBackup(source, now)` -> `{ app: "tabata-timer", version: 2, exportedAt, workouts,
  history, profile, measurements, lifetime, settings }`. `settings` contains only training
  preferences (sound, countdown beeps, volume, vibration, confetti); theme and
  `lastBackupAt` stay device-local.
- `parseBackup(text)` validates the envelope, rejects newer versions, then normalizes every
  section, counting invalid records as `skipped`. Missing optional sections (v1 backups)
  come back as `null`/empty, so old files still import.
- `planImport(existing, incoming)` dedupes by id. A workout whose id exists but whose content
  differs is imported as a copy with a new id and `" (imported)"` appended to its name.
  Measurements merge by date with the newer `updatedAt` winning, lifetime counters merge by
  max per device id, and an imported profile only applies when its `updatedAt` is newer.
  Settings are applied when present. Import removes matching delete tombstones so an
  explicit restore is not immediately deleted again.
- `backupFileName()` -> `tabata-backup-YYYY-MM-DD.json`.

`features/backup/io.ts` handles the browser side: on coarse pointers with `navigator.canShare`
it uses the share sheet, otherwise an anchor download. Import files are capped at 5 MB.
`lastBackup.ts` treats a backup older than 14 days as stale and formats "Today / Yesterday /
N days ago / date". `shouldShowBackupReminder` suppresses the Settings warning for signed-in
users, since cloud sync already covers workouts and history; the export/import rows stay
available to everyone.

### 5.8 PWA and offline

- `vite.config.ts`: `registerType: "prompt"`, `injectRegister: false`, Workbox precache for
  js/css/html/svg/png/ico, `cleanupOutdatedCaches`, `clientsClaim`.
- `PWABadge` (rendered by the root route) calls `useRegisterSW`, polls for updates hourly,
  and shows toasts: "Ready to work offline" and "A new version is available" with a Reload
  action.
- `pwaInstall.ts` captures `beforeinstallprompt` at module load and exposes a tiny external
  store (`subscribePwaInstall`, `isStandaloneMode`, `isIosPlatform`, `IN_APP_BROWSER`).
  `InstallButton` renders nothing when standalone, iOS instructions on iOS, and the native
  prompt elsewhere.
- `devOptions.enabled` is `false`; `dev-dist/` only appears if you turn it on.

### 5.9 Theming and design tokens

Tokens live in `src/index.css`: raw values on `:root` / `.dark`, mapped to Tailwind via
`@theme inline` as `--color-*`.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--surface` | `#f4f5f7` | `#0a0c10` | app background |
| `--surface-2` | `#ffffff` | `#131720` | cards, sheets |
| `--surface-3` | `#e8eaee` | `#1c222c` | chips, segmented controls |
| `--line` | `#d6dae1` | `#28303b` | borders, dividers |
| `--fg` | `#0d1117` | `#f3f5f9` | text |
| `--muted` | `#5b6472` | `#8b95a7` | secondary text (`text-muted-foreground`) |
| `--accent` | `#a8e000` | `#d4ff3a` | brand / volt lime (`bg-brand`) |
| `--work` | `#b8280c` | `#ff5a36` | work phases, destructive, chart bars |
| `--rest` | `#076a58` | `#2ee6c8` | rest phases |
| `--break` | `#1f57a7` | `#5aa9ff` | round rest |
| `--prepare` | `#924b04` | `#ffb020` | prepare phase |

Dark mode is a `.dark` class on `<html>` (`@custom-variant dark`), applied by
`features/theme/applyTheme.ts`, which also updates `<meta name="theme-color">`.
`useThemeSync` (root route) keeps it in sync with the store and `prefers-color-scheme`.
Scrollbars are themed globally in `index.css`: `--line` thumb with a rounded, inset
WebKit thumb and `--muted` on hover; Firefox gets the equivalent via
`scrollbar-width`/`scrollbar-color`. iOS ignores these and keeps its overlay scrollbars.

`index.css` also contains hand-written timer layout CSS (`.timer-layout`, `.timer-stage`,
`.timer-ring`, `.timer-countdown`, ...). A landscape media query switches the timer to
ring-left / controls-right on short viewports; a container query on `.timer-ring` sizes the
countdown, and short-portrait queries cap the ring. Prefer editing those classes over
duplicating layout logic in components.

### 5.10 Auth, profile and cloud sync

**Firebase config.** `VITE_FIREBASE_*` values come from `.env.local` (see `.env.example`);
they are public client config. `features/auth/firebaseClient.ts` loads `firebase/app`,
`firebase/auth` and `firebase/firestore` **dynamically** so the entry chunk does not include
the SDK. `isFirebaseConfigured` is false when any required value is empty or starts with
`REPLACE_ME`, which is how the app runs local-only out of the box. Firestore is initialized
with `persistentLocalCache` + `persistentMultipleTabManager`; a second initialization (HMR)
falls back to `getFirestore`.

**Auth.** Google is the only provider and uses `signInWithPopup` (not redirect, which
needs cross-origin storage that modern browsers block). `initAuth()` runs once from
`useAuthListener` at the root route: it subscribes to `onAuthStateChanged`, maps the Firebase
user into `AuthUserSchema`, and mirrors the display name/email/avatar into the profile store
via `applyAuthUser`. `signInWithGoogle()` guards against duplicate attempts while a popup is
open, shows the "Signed in as …" toast on success, treats `auth/popup-closed-by-user` as a
cancellation, and surfaces `auth/popup-blocked` plus other failures as toasts.
Signing out clears the Firebase session and stops sync; local data is untouched.

**Account deletion.** `features/auth/deleteAccount.ts` powers Profile → Delete account.
The user must type `delete everything` in `DeleteAccountSection`, which then opens a Google
popup to refresh the credential (needed for sensitive auth operations). `stopSync()` waits
for in-flight Firestore writes, `deleteAllUserData()` empties every subcollection
(workouts, history, measurements, lifetime, tombstones) before deleting `users/{uid}`, and
only then is the Firebase Auth user removed. If deletion
fails after cloud data was removed, sync restarts so locally held data is restored to
Firestore. Local device data is deliberately left in place; the Google account itself is
not affected.

**Profile.** `features/profile/store.ts` (`tabata-profile`) owns `profile` and
`measurements`. Weight is one entry per local day (`localDateKey`, padded `YYYY-MM-DD`),
upserted by date and always stored in kg; height is stored in cm. Units only change
display/input values. Date of birth is stored as a padded local `YYYY-MM-DD` string and the
age is derived with `features/profile/age.ts` (`getAge`, `validateDateOfBirth`,
`dobInputBounds`), never persisted. The minimum age (13) and maximum (120) are checked from
the derived age at save time, not inside the Zod schema, because they depend on today's
date. The profile store migration to version 2 drops the legacy numeric `age`; users enter
a date of birth once. The units toggle in Settings → Measurements writes to the profile
store immediately so the weight module converts with it; an in-progress height input is
converted too. Units live on `UserProfile` (synced) and must never be duplicated in
`tabata-settings`.
`ProfilePage` composes: `ProfileHero` (avatar, name, sign out, and an "Account details"
link for signed-in users; signed-out users see the local-first explanation and sign-in
button),
`TrainingSnapshot` (lifetime sessions / lifetime time / day streak strip),
`BodySection` (`WeightCard` +
`WeightTrend` inline SVG, lazy `WeightDatePicker`, latest-five recent entries, and a
collapsible `BodyDetailsCard`), and `TrainingSection` (Overview/Sessions shadcn `Tabs`
with lazy `HistoryCharts` and `HistoryList`). Body details default open when empty and
collapsed to a summary when set; a successful save collapses the section. Weight deletion
uses the same `AlertDialog` confirmation pattern as session deletion. `BodyDetailsCard` uses shadcn `Select` and
`Field`/`FieldLabel`/`FieldError`. Weight input is text with `inputMode="decimal"`;
`normalizeWeightInput` accepts a dot or comma and keeps one decimal place. The recent-entries
preview shows the latest five with no row actions; "Show all" opens `/profile/measurements`,
which lists every entry, scrolls with the page, edits weight inline, and deletes through the
same `AlertDialog`. Entry dates stay fixed while editing because entries are keyed by day.
`/profile/details` renders `AccountDetailsScreen`: identity (avatar, name, email), sync
status and error, and a danger-zone card with `DeleteAccountSection`. The account-type
badge was removed because Google is the only sign-in provider; sign out stays on the
profile card. `account.ts` holds `initials` and `accountName`, shared by `ProfileHero` and
`AccountDetailsScreen` through `ProfileAvatar`.
The Sessions panel copies the measured Overview height and scrolls internally, so the
Training card does not grow with the session list.

`BmiIndicator` is derived, never stored: `getBmiSummary(latestWeightKg, profile.heightCm)`
returns null unless both values exist, and the card shows the one-decimal value plus a
colour-coded category (underweight, healthy, overweight, obese). BMI is display-only,
so it needs no schema or sync change. A persistent tip under the weight form recommends
weighing at the same time each day, ideally in the morning. The Body card groups latest
weight and BMI in a summary panel, then separates the trend, log form and recent entries
with dividers and larger spacing. The latest-weight date sits on its own line with the delta
below it, and the delta omits the year when the previous entry is in the same year as the
latest one.

**Weight goal.** `BodySection` puts a compact goal `Select` in its header (Cutting /
Maintaining / Bulking). `profile.goal` is a synced, optional `UserProfile` field; the pure
tone helper is `features/profile/goal.ts`. The latest-weight delta keeps its real arrow
direction and is green (`text-rest`) when the change moves toward the goal, red (`text-work`)
when it moves away, and muted when maintaining or no goal is set. "No change" is always
neutral. The visible "on track / off track" suffix and an `sr-only` direction keep the
meaning from relying on colour alone.

**Target weight.** `profile.targetWeightKg` is an optional synced field (20–400 kg, nullable;
no store version bump because every consumer treats absence as "unset"). `WeightCard` shows a
`Target 75.0 kg · 3.2 kg to go` / `Goal reached` line under the latest weight, or
`Set target weight` when empty. Tapping it opens `TargetWeightDialog`, which converts units at
the boundary and writes through `updateProfile` (stamping `updatedAt`); the dialog also offers
Remove. Progress is computed by the pure `getTargetProgress(latestKg, targetKg, goal)`:
cutting is reached at or below the target, bulking at or above it, maintaining/no goal only
reports the absolute distance. The `Target` suffix stays in the user's chosen units, and the
reached state is conveyed by text as well as `text-rest` colour.

**Lifetime counters.** `features/lifetime/` (`tabata-lifetime`) fixes the history cap. Each
install owns a random `deviceId`; `recordSession` (called by `RunPage` next to `addEntry`)
increments that device's monotonic `sessions`/`seconds`. On first run with the store absent,
existing history is converted into one record with the shared id `"migrated-history"`, so a
device that already synced the same history does not count it twice. `lifetimeTotals` sums all
device records for `TrainingSnapshot`; the day streak still comes from `HistoryEntry`. Merging
is idempotent: same-id records keep the highest value per field, and different ids are summed.
The counters survive the 1000-entry cap and `clearHistory()`; there is no reset action.

**Sign-in nudge.** `useSignInPrompt` (mounted in `TabsLayout`) shows a toast only when
Firebase is configured, the user is signed out, there is local data, the route is not
`/profile`, and the last nudge was at least 7 days ago (`tabata-signin-prompt-at`).

**Firestore layout.**

```
users/{uid}                        profile document (UserProfile + createdAt)
users/{uid}/workouts/{workoutId}   Workout
users/{uid}/history/{entryId}      HistoryEntry
users/{uid}/measurements/{date}    WeightEntry (doc id = YYYY-MM-DD)
users/{uid}/lifetime/{deviceId}    LifetimeRecord (doc id = device id)
users/{uid}/tombstones/{kind:id}   deletion marker (kind, id, deletedAt)
```

`firestore.rules` allows read/write only when `request.auth.uid == userId`. Deploy the
rules in the Firebase console (or `firebase deploy --only firestore:rules`).

**Sync model.** `features/sync/engine.ts` runs only while signed in. On start it fetches the
cloud snapshot, merges it with local data, applies the merged snapshot, writes the diff back,
then subscribes to both Firestore and the local stores.

- Workouts: newest `updatedAt` wins per id; missing counts as `0`; local wins ties.
- History: union by id (immutable), sorted by `completedAt`, capped at 1000.
- Measurements: one per date; newest `updatedAt` wins; remote wins ties.
- Lifetime: union by device id; each counter keeps its highest value (monotonic, so an
  increment is never lost and merging is idempotent). The merged record is queued back when
  local was ahead of the incoming document.
- Tombstones: union by `kind:id`, newest `deletedAt` wins. A tombstone drops an item whose
  timestamp is not newer (workouts/measurements use `updatedAt`, history uses
  `completedAt`), and an edit made after the deletion wins and removes the tombstone. They
  live in the local `tabata-tombstones` store and the `tombstones` subcollection, are
  pruned after 90 days, and are written/deleted alongside the normal queue. This is what
  stops a signed-out delete from being restored by union merge.
- Profile: newer `updatedAt` wins, and the newer doc's explicit values override; missing
  (`undefined`) optional fields fall back to the older doc.
- Local changes are diffed (`diff.ts`), queued and written through after a 400 ms debounce.
  Deletes are written immediately through the same queue.
- `applyingRemote` guards the store subscriptions so cloud-applied changes are not echoed
  back. Remote handlers compare timestamps and re-queue local data when local is newer.
- Sync failures set the `sync` store status to `error`, show one toast per session, and keep
  changes local; they retry on the next sign-in. `writeMergedData` batches at 450 writes and
  strips `undefined` recursively because Firestore rejects it.
- `stopSync()` is async and awaits writes that were already running, which makes it safe for
  account deletion (`deleteAllUserData`) to run immediately afterwards.

### 5.11 Layout shell

- `PageContainer`: `mx-auto w-full max-w-md px-5 md:max-w-2xl`. Every tab page uses it.
- `PageHeader`: page title (h1) plus optional right slot.
- `TabsLayout`: `h-dvh` flex column, scrollable `main`, `AppNav` pinned at the bottom with
  safe-area padding and extra padding in standalone mode.
- Fullscreen surfaces (timer, editor) use `fixed inset-0 z-30` and their own header, and
  handle `env(safe-area-inset-*)` manually.

### 5.12 Workout sharing

`features/workouts/share.ts` is pure and unit-tested. It turns a workout into a stateless
link, so sharing needs no backend, account or new dependency.

- Wire payload: `{ v, n, r, p, rr, s, i }`; items are `["w", label, duration]` or
  `["r", duration]` (rest labels are implicit and always `"Rest"`). Ids and `updatedAt` are
  deliberately omitted.
- `JSON -> TextEncoder -> base64url` (strip `=`); the link is `#/import?d=<token>`.
  Do not switch to `btoa(JSON.stringify(...))` — it throws on emoji/non-Latin1 labels.
- `encodeWorkout` returns `null` above `SHARE_LIMITS` (200 items / 12k token), and the
  dialog shows "too large" instead of handing out a link that cannot be imported.
- `decodeWorkout` rejects malformed/unknown-version/oversized payloads, mints fresh ids with
  `crypto.randomUUID()`, then validates through `WorkoutSchema.safeParse`. A crafted link can
  only produce a workout the editor could have produced.
- `WorkoutCard` has a share icon; `HomePage` owns `ShareWorkoutDialog` (readonly link input,
  clipboard copy, optional `navigator.share`).
- `/import` declares `validateSearch` for `d`; a missing/invalid token renders the error
  state with a back link. Import uses `getCopyName` when the name is taken, skips identical
  content by comparing canonical tokens, and calls `addWorkout`, which syncs normally.
- No lifetime/QR/short-link machinery: the link is the whole transport. Long workouts make
  long URLs, and an installed iOS PWA has separate storage from Safari, so a shared link may
  add the workout to the browser copy of the app.

---

## 6. Conventions

**Components**

- Function components with named exports; pages are thin wrappers that read params/store and
  delegate to a feature screen.
- Props are inline object types unless reused. No `React.FC`.
- Tailwind classes inline; conditional classes via `cn()`.
- Destructive actions always go through `AlertDialog` / `ConfirmDialog`, never `confirm()`.
- Every page calls `useDocumentTitle(...)`.
- Toasts come from `features/toast/store` (`toast.success/error/info/delete`), never directly
  from the shadcn toast primitive.

**State**

- One Zustand store per feature, colocated with the feature. Select the narrowest slice:
  `useStore((s) => s.field)`.
- Pure logic (engine, stats, charts, backup, copyName) lives outside components so
  it can be unit-tested in the node environment.
- Time-dependent pure functions take an injected `now` for deterministic tests.

**Accessibility**

- Interactive non-buttons get `role`, `tabIndex`, and Enter/Space handling (see
  `WorkoutCard`).
- Icon-only buttons need `aria-label`.
- Dialogs: `AlertDialog` for destructive flows, `ConfirmDialog` (native `<dialog>` +
  `showModal`) for import confirmation.
- Timer announces phase changes and the 3/2/1 countdown through a `role="status"`
  `aria-live="polite"` region.
- Charts keep Recharts' default `accessibilityLayer` and add `sr-only` summaries.

**Formatting**

- `formatDuration(seconds)` -> `m:ss`, minutes unbounded (90 min renders `90:00`).
  `TrainingSnapshot` has a local `formatTotal` for `1h 5m`; charts have `formatSecondsShort`.
- Dates use `Intl.DateTimeFormat(undefined, ...)` so they follow the user's locale.

---

## 7. Invariants and gotchas

1. **Storage keys are `tabata-*`.** They are user data. Changing a key without a migration
   silently wipes workouts/history. Bump `version` and add `migrate` if the shape changes.
2. **`index.html` reads `tabata-theme` directly.** Keep that script in sync with the theme
   store.
3. **History is capped at 1000 entries.** Charts and the session list are a sliding window.
   Use `tabata-lifetime` / `recordSession` for anything labelled "lifetime" or "all time";
   never derive lifetime totals from `entries`.
4. **The timer is not persisted.** A reload during a workout loses it. Do not "fix" this
   without being asked; it is a deliberate product decision.
5. **`durationSeconds` is the planned workout length**, not measured elapsed time, so
   duration charts reflect workout configuration rather than effort. This is why there is no
   session-duration trend chart.
6. **Recharts zero bars are invisible.** E2E bar-count assertions assume this; if you change
   to an explicit zero-height bar, those tests must change.
7. **Workout names appear twice in Profile's training module** (Sessions list + chart
   axis/caption), though in different tabs. E2E must scope by
   `data-testid="session-entry"` or by `role="region"`, never bare `getByText(name)`.
8. **The History chart bundle is lazy.** Do not import Recharts from `TrainingSection`,
   `ProfilePage`, or any eagerly loaded module, or the entry chunk grows by ~120 kB gzip.
9. **`/run` lives outside `TabsLayout`.** If you move it under tabs, the tab bar appears
   during workouts.
10. **Audio requires a gesture.** Any new sound must be reachable after `unlockAudio()`.
11. **`getTotalSeconds` and `buildPhases` are the only phase math.** Do not duplicate the
    prepare/round-rest/skip-last-rest rules in components.
12. **Local day boundaries, not UTC.** `dayKey`, chart buckets and measurement dates use local
    dates; do date arithmetic with `Date#setDate`, never by subtracting 86_400_000 ms (DST).
    `dayKey` is non-padded; profile measurements use padded `YYYY-MM-DD` (`localDateKey`).
13. **shadcn here is Base UI, not Radix.** Props/behaviour differ (`data-checked`,
    `onCheckedChange`, `render` instead of `asChild` in places). Check the existing
    primitive before assuming Radix APIs.
14. **Cloud sync is optional and must stay that way.** Nothing on the local path may require
    Firebase, a signed-in user, or the network. `isFirebaseConfigured` false must boot a fully
    working local app (covered by `e2e/profile.spec.ts`).
15. **Store metrics, display units.** Weight is always kg and height always cm; convert only
    at the UI boundary. Do not persist pounds/inches.
16. **Firestore rejects `undefined`.** Any new synced field must be optional in the schema and
    pass through `stripUndefined` (or be omitted) before `setDoc`/batch writes.
17. **Auth uses Google popup, not redirect.** `signInWithPopup` avoids the cross-origin
    storage requirement that breaks `signInWithRedirect` on modern browsers. Do not switch
    back without solving the authDomain/proxy/browser-storage constraint.
18. **Sync writes are debounced and guarded.** `applyingRemote` must wrap every store update
    driven by Firestore, or the app will echo cloud data back and loop.
19. **`/history` is a redirect, not a page.** Keep it so old links and installed-PWA history
    entries keep working.
20. **Shared workout links are untrusted input.** Decode only through `decodeWorkout`
    (size caps + `WorkoutSchema`), mint a fresh id locally, and never reuse the sender's
    `id`/`updatedAt`. The token is also the duplicate fingerprint; changing the payload shape
    invalidates old links, so bump `SHARE_VERSION` if it ever changes.
21. **Deletions need tombstones.** Synced deletions must go through the store diff path that
    records a tombstone; otherwise union merge resurrects them on the next sign-in. A local
    edit newer than the deletion wins and removes the tombstone. They are pruned after 90
    days, so a device offline longer can still restore stale data (accepted edge).

---

## 8. Testing

### Unit tests (Vitest, node environment)

- Location: `src/__tests__/<feature>/*.test.ts`, mirroring `src/features`.
- Config in `vite.config.ts`: `environment: "node"`, `include: ["src/__tests__/**/*.test.ts"]`,
  `restoreMocks: true`.
- There is no DOM and no Testing Library, so component rendering is not unit-tested.
  Everything meaningful is extracted into pure functions.
- `src/__tests__/factories.ts` holds shared builders; `charts.test.ts` and `stats.test.ts`
  use fixed `new Date(2026, 10, 10, 12).getTime()` timestamps.
- Cover: engine phase building, timer store transitions, workout CRUD, validation, copy-name
  rules, history stats/charts, lifetime counter store/merge, backup parse/plan (including
  v1/v2 compatibility), deletion tombstones and their merge rules, last-backup formatting,
  profile/measurement schemas and conversions, derived age from date of birth, target-weight
  progress, sync merge/diff, and the sign-in prompt policy. `signInPrompt.test.ts` stubs
  `localStorage` with `vi.stubGlobal` because the environment is node.

### E2E tests (Playwright)

```
e2e/
├─ fixtures/workouts.ts     deterministic workouts (fastWorkout for short runs,
│                           shareableWorkout for link tests)
├─ fixtures/history.ts      historyEntries (2 recent) + historySpread (4 across days)
├─ support/seed.ts          seedWorkouts / seedHistory via addInitScript
├─ home.spec.ts             render, preview, start
├─ editor.spec.ts           defaults, fixed rest rows, name limits, create, edit, delete
├─ timer.spec.ts            pause/resume, stop confirmation, finish screen, finish -> history + lifetime
├─ history.spec.ts          delete entry, clear all, charts + range dropdown
├─ import.spec.ts           share link + clipboard, import, duplicate skip, name collision,
│                           invalid link
├─ profile.spec.ts          nav/redirect, local account, stats, training tabs, body details
│                           (date of birth -> age), collapse, weight, goal-aware delta colors,
│                           units, calendar date pick, target weight progress/units, lifetime
│                           totals after history clear, measurements page edit/delete,
│                           recent-entry preview, account-details navigation
└─ settings.spec.ts         toggle persistence, units persistence, backup reminder, export
```

Rules:

- Config: Chromium only, `baseURL http://localhost:4173`, webServer runs
  `npm run dev -- --port 4173 --strictPort`, `reuseExistingServer` outside CI.
- E2E forces local-only mode by setting every `VITE_FIREBASE_*` var to `""` in the webServer
  env (empty process vars win over `.env.local`). This keeps tests off any real Firebase
  project and stops the sign-in prompt from racing assertions.
- Seed state with `page.addInitScript` writing the exact persist envelope
  (`{ state: {...}, version: n }`) — this is why storage versions matter.
- **Use relative imports in `e2e/`** (`../../src/...`). Playwright's runtime does not resolve
  the `@/` tsconfig alias, even though `tsconfig.e2e.json` declares it for typechecking.
- Prefer roles and labels (`getByRole`, `getByLabel`). Use `exact: true` when a name is a
  prefix of another ("Start Core Burner" vs the card's button).
- Scope ambiguous text to a container (`getByTestId("session-entry")`,
  `getByRole("region", { name: "Training volume" })`).
- Don't assert on Recharts tooltips by hovering; assert `figcaption` summaries and bar counts.
- Profile specs suppress the periodic sign-in nudge with an `addInitScript` that writes
  `tabata-signin-prompt-at`, so toasts don't race assertions.
- Profile's Training tabs default to Overview. Click the Sessions tab before asserting
  `session-entry` rows. Body details collapse to a summary once saved, so expand the
  `Body details` trigger before reading the form after a reload.
- Artifacts (`test-results/`, `playwright-report/`, `blob-report/`) are git- and ESLint-ignored.

---

## 9. Known gaps / intentional omissions

- Workout preview modal has no `role="dialog"` or focus trap; E2E asserts its heading instead.
- No route-level code splitting; only the charts and date-picker chunks plus the Firebase SDK
  are split. The main bundle is ~712 kB raw (~231 kB gzip), so `vite build` prints a >500 kB
  warning.
- No resume-after-reload, no background notifications, no per-phase history data.
- Cloud sync covers workouts, history, profile, body measurements, lifetime totals and
  deletion tombstones; it does not sync settings/theme (those stay device-local).
- Google is the only auth provider; there is no email/password sign-in.
- The sync engine has no explicit offline queue: failed writes are dropped after the error
  toast and only retried by later mutations or the next sign-in. Tombstones are persisted
  locally, so deletions survive this and replay on the next sync.
- Tombstones expire after 90 days. A device that stays offline longer than that can still
  merge its stale copy back after reconnecting.
- Workout sharing is link-only: no QR codes, short links, or paste-a-code entry point. Links
  grow with workout size, and an installed iOS PWA has separate storage from Safari, so a
  shared link may import into the browser copy of the app.
- No dark/light screenshot regression tests; visual checks are manual.

---

## 10. Recipes

**Add a feature module**

1. `src/features/<name>/` with `store.ts` (if stateful), `types/schemas.ts` +
   `types/types.ts`, `components/`, and pure helpers at the feature root.
2. If persisted: `persist(..., { name: "tabata-<name>", version: 1, migrate })` and normalize
   with Zod in `migrate`.
3. Add a page in `src/pages/`, wire a route in `src/router.tsx` (tabs vs root), and add a nav
   entry in `AppNav` if it deserves a tab.
4. Add unit tests for the pure parts and an E2E spec if it changes user-visible state.

**Add a setting**

1. Field + setter in `features/settings/store.ts` (keep the existing version, or bump and
   migrate).
2. Row in `SettingsScreen` inside the right section, using `Switch` with
   `data-checked:bg-brand data-unchecked:bg-surface-3` and an `aria-label`.
3. E2E: toggle, reload, assert persisted value.

**Add a chart**

1. Pure aggregator in `features/history/charts.ts`, injectable `now`, plus unit tests.
2. Render inside `HistoryCharts.tsx` only — preserve the lazy boundary.
3. Theme via `var(--color-*)`, disable animation, add `sr-only` summary text.
4. E2E: assert the region, the caption text, and a structural count.

**Add a persisted field to Workout**

1. Update `SessionItemSchema` / `WorkoutSchema` with a `.default(...)` so old payloads still
   parse.
2. Bump `tabata-workouts` version and rely on `migrate` + `normalizeWorkout`.
3. Update the editor defaults and the E2E seed fixtures.
4. If the field must sync, make sure the mutation stamps `updatedAt` (the merge uses it) and
   that the value is JSON-safe and has no `undefined` (see invariant 16).

**Add a synced collection or field**

1. Add the Zod schema to the owning feature and make new fields optional/defaulted so old
   local and cloud documents still parse.
2. Add read/write/subscribe support in `features/sync/firestore.ts` and wire the handlers in
   `engine.ts` (wrap remote store updates in `applyingRemote`).
3. Include the collection in `SyncSnapshot`, `mergeSnapshot` and `writeMergedData`.
4. Add unit tests for the merge rule and an E2E assertion on the local behavior (sync itself
   is not E2E-tested because there is no Firebase emulator).
