---
name: testing-events-app
description: How to run and UI-test the Events/Activities RTK demo app (Vite :3000 + Express/tsx API :3001) locally, including how to trigger and observe error states, role gating, and validation failures.
---

# Testing the Events + Activities app locally

## Start the app
```bash
rm -f server/data/events.sqlite            # optional: start from an empty DB
npm run dev                                # concurrently: tsx server.ts (:3001) + vite (:3000)
curl -s localhost:3001/api/events          # expect [] or a JSON array
curl -s -o /dev/null -w '%{http_code}\n' localhost:3000   # expect 200
```
No auth, no credentials, no secrets needed. Vite proxies `/api` → `localhost:3001`.
`npm install` (blueprint maintenance) is sufficient; Node 20.18 prints a Vite version warning that is harmless.

Non-UI checks: `npx vitest run`, `npx tsc -p tsconfig.json --noEmit`, `npm run build`.

## Browser setup for recordings
- Launch Chrome, then maximize with `wmctrl -r :ACTIVE: -b add,maximized_vert,maximized_horz`.
- The page is tall; press `Ctrl+-` twice (~80% zoom) so the create form, events card and selected-event panels fit.
- The "Live data flow" panel is **sticky at the top and overlaps form fields when you scroll**. If a click seems to do nothing, the sticky panel is probably intercepting it — scroll so the target field sits below y≈380, or use the panel's "Collapse" button (but note `flowError` is only rendered while the panel is expanded).

## Where errors show up in the UI
- Flow panel detail area: `<p className="error">{flowError}</p>` (set by `runAction`'s catch in `src/App.jsx`).
- Events card: `<p className="error">{error}</p>` when `state.events.status === 'failed'`.
- The flow panel's `SQLite` stage payload (click the "SQLite" tile) shows the resolved result — useful to confirm a real DB row rather than an error string.

## Triggering each error class from the UI
- **Authorization failures (client-side policy, no network request):** set the "User role" select to `Viewer`, then attempt Save event / Save event changes / Update activity / Delete event. Expect `You are not allowed to create|update|delete events.` / `...update activities.` Viewer may only read (`src/policies/authorization.js`).
- **API 400 validation:** as Organizer, submit the create form with blank Date and Location → `Missing required event fields: date, location (POST /api/events/ → 400)`.
  - Gotcha: a *partially* cleared `<input type="date">` makes Chrome's own native constraint validation block form submission ("Please enter a valid value…") so the app never runs. Clear each date segment (click segment → `Delete`, arrow to next) until the field reads `mm/dd/yyyy`.
- **API 404 / malformed JSON / unknown endpoint:** easiest via curl (`/api/events/does-not-exist`, `/api/nope`, `-d '{bad json'`). The API is expected to log **nothing** for these; only unexpected 500s log a stack.
- **Upstream down:** `pkill -f "tsx server.ts"` → the Vite proxy answers **502**, so the UI shows `Bad Gateway (... → 502)`.
- **True fetch rejection (`could not reach the server`):** additionally `pkill -f "vite --port 3000"`. The already-loaded SPA keeps running, `fetch` rejects at the network layer, and the message becomes `PUT /api/events/... could not reach the server`. Restarting Vite triggers a full page reload (React state resets), so capture evidence before restarting.

## Expected console noise
`src/utils/errors.js` `logError` intentionally `console.error`s every handled failure as `[events/<thunk>] …` and `[runAction/<Action>] …`. These are expected. What should NOT appear: `Uncaught (in promise)`, unhandled rejections, or a blank page (an `ErrorBoundary` wraps the tree).

## Devin Secrets Needed
None — the app is fully local and unauthenticated.
