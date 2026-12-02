# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

API Sniffer Pro: a Chrome Manifest V3 extension (TypeScript + React 18 + Tailwind, built with Vite) that captures a page's fetch/XHR traffic and shows it in a DevTools panel. It can export it (Postman, OpenAPI, HAR, Markdown, JSON, bug-report ZIP), generate code from it, and replay requests. PRO features are gated by a license validated against a Firebase backend in `backend/`.

## Commands

Extension (repo root):
- `npm run build`: `tsc` type-check (strict, `noUnusedLocals`/`noUnusedParameters`), then `vite build` to `dist/`. Load `dist/` via chrome://extensions → "Load unpacked".
- `npm run watch`: rebuild on change. You still need to reload the extension in chrome://extensions.
- There is no test runner or lint script. `npm run build` is the only check.

Backend (`cd backend`): `npm run build` (tsc), `npm run serve` (Firebase functions emulator), `npm run deploy`. `test-license.ps1`/`.sh` curl the license endpoints.

Releases: bump the version in **both** `package.json` and `public/manifest.json`, run `npm run build`, then zip the *contents* of `dist/` into a `v_<version>/` folder for the Chrome Web Store. `package-extension.ps1` and `package-update.ps1` are stale (hardcoded version, wrong paths), so don't rely on them.

## Architecture

**Capture runs entirely in DevTools through `chrome.devtools.network`.** No content scripts, no injected page scripts, no webRequest, and no host permissions are needed. Capture only happens in the inspected tab while DevTools is open.

1. **DevTools page** (`src/devtools/devtools.ts`): the capture engine. Chrome loads it whenever DevTools opens, before the panel is shown.
   - It backfills with `getHAR()` and listens to `onRequestFinished`.
   - It keeps only API resource types (`fetch`, `xhr`, `websocket`, `eventsource`; preflights, documents and static files are dropped) and reads bodies with `request.getContent()`.
   - It puts the results in a `CaptureStore` (`src/devtools/captureStore.ts`): in memory, capped at 5000 calls, kept across navigations.
2. **HAR → ApiCall** (`src/capture/harToApiCall.ts`): pure conversion functions with no `chrome.*` calls. Per-phase `timings` (-1 means the phase did not happen), `transferSize`, `size`, `httpVersion`, `initiator` and `resourceType` come from Chrome's HAR fields (`_resourceType`, `_transferSize`, `_initiator`, `_fromCache`). HTTP/2 pseudo-headers (`:authority`, ...) are dropped.
3. **Panel** (`panel.tsx` → `App.tsx`, a large single component holding most UI state): gets the same store object, either from `findCaptureStore()` scanning sibling frames of the DevTools window or from the DevTools page's `panel.onShown` handoff (`STORE_GLOBAL` / `STORE_READY_EVENT`). It reads `getCalls()` and `subscribe()`s. Don't route captured calls through the service worker.
4. **Console capture** (`src/devtools/consoleCapture.ts`): opt-in through the panel's "Capture console" checkbox, stored in `chrome.storage.local.captureConsoleLogs`. Installed in the page with `inspectedWindow.eval`, reinstalled on navigation, and read by the bug-report exporter.
5. **Service worker** (`src/background/serviceWorker.ts`): only `CAPTURE_SCREENSHOT`, `GET_TAB_INFO` and the feedback-form messages from the popups. On update it deletes the legacy storage keys (`history`, `settings`, `allowedDomains`).
6. **Popups**: `public/popup.js`/`popup.html` (a plain-JS usage guide plus feedback and share) and `public/feedback-popup.js`.

**Build wiring** (`vite.config.ts`):
- The Rollup inputs map to fixed output paths (`background/serviceWorker.js`, `devtools/devtools.js`, `devtools/panel.js`, `feedback-popup.js`) that `manifest.json` and the HTML files reference.
- A custom `closeBundle` plugin copies `manifest.json`, `popup.html`, `feedback-popup.html`, the devtools HTML and the icons into `dist/`. A new entry point or HTML page needs changes in both places.
- `devtools.html` loads `devtools.js` as `type="module"` because it shares chunks with the panel.

**Legacy docs**: `DYNAMIC_PERMISSIONS_*.md`, `DEBUG_GUIDE.md`, `TEST_CONSOLE_LOGS.md` and `TROUBLESHOOTING.md` describe the old capture path (≤ 1.4.0) and are out of date.

**Licensing / gating**:
- `src/types/licenseTypes.ts` defines `PLAN_FEATURES` (per-plan `FeatureLimits`), the backend and pricing URLs, and `FREE_PRO_UNTIL` / `isFreeProPromoActive()`. That one promotion date drives both feature gating and the panel banner.
- `src/utils/licenseManager.ts` sends every key to `${LICENSE_API_URL}/license/validate`; there is no client-side test-key shortcut. Test with the emulator instead. Keys are normalized like the server does (`normalizeLicenseKey`).
- Results are cached for 24h. If revalidation fails because the server is unreachable (network error or 5xx), the last good result stays valid for 7 days, with a retry every hour. If the server rejects the key, the cached license is deleted.
- In the UI, call `checkFeature(...)` / `LicenseManager.hasFeature(...)` before a PRO action and show `PaywallModal` when it fails. The free plan's `maxApiLogs` is a rolling window: the panel keeps the newest calls.
- The backend (`backend/src`) is Express on Firebase Functions with Firestore and Stripe webhooks. `/stripe/webhook` verifies the Stripe signature against `req.rawBody`. `/license/activate|deactivate|renew` need the `x-admin-key` header (`requireAdmin`). Secrets come from env vars or `functions.config()` (`backend/src/config.ts`). Backend check: `cd backend && npm run build`.

**Panel behaviour**:
- **Replay** (`src/utils/requestReplay.ts`) runs `fetch` inside the inspected page through `inspectedWindow.eval` and polls for the result, so it uses the page's cookies and CORS.
- **Exports from the Export menu** go through `redactApiCall` unless "Redact secrets" is unticked.
- **The feedback prompt** is an in-panel banner, not a popup window.
- **Bug-report screenshots** request the optional `<all_urls>` permission when the Screenshot box is ticked. `captureVisibleTab` needs it or `activeTab`.

**Performance analysis**:
- `src/analysis/` holds pure functions with no `chrome.*` calls, except `load/savePerfSettings`.
  - `endpoints.ts` groups URLs into endpoint patterns (`/users/:id`; GraphQL is split by `operationName`).
  - `stats.ts` computes per-endpoint percentiles, error rates and sizes. WebSocket and event-stream calls are excluded because their duration is the connection's lifetime.
  - `insights.ts` detects issues: errors, slow endpoints (by p95), duplicates, N+1 bursts, retries, large or uncompressed responses.
  - `waterfall.ts` does the timeline layout.
  - `perfSettings.ts` holds the thresholds, stored in `chrome.storage.local.perfSettings`.
  - `compare.ts` compares two sets of calls per endpoint. "Regressed" means p95 grew by ≥20% and ≥100ms, or the error rate by ≥5 points.
  - `report.ts` builds a standalone HTML report: escaped, with no scripts, headers, bodies or query values.
- The UI is in `src/devtools/components/perf/` and `components/sessions/`. `App.tsx` switches between the Requests, Performance and "Sessions & compare" views.
  - The Requests and Performance views show `displayCalls`: an opened saved session (`viewedSession`) or the live capture. Live capture continues in the background.
  - The Performance view analyses the calls that pass the search, method and type filters.
  - "Show calls" sets an id filter on the Requests list.

**Saved sessions** (`src/sessions/`):
- Stored in the panel's IndexedDB (`api-sniffer-sessions`), not `chrome.storage`, because of its size cap. Metadata and calls are in separate object stores so the list loads fast.
- `sessionFile.ts` (pure) builds sessions (optionally without bodies, redacted by default) and reads/writes the shareable `.apisniffer.json` file (`format: 'api-sniffer-session'`, `version: 1`). An import is validated and gets a new id.

**Other modules**:
- `src/exporter/`: bug-report ZIP (HAR, cURL, summary, redaction of sensitive headers/values, JSZip).
- `src/utils/export.ts`, `codeGenerator.ts`: export formats and code generation.
- `src/utils/requestReplay.ts`: request replay.
- `src/donations/` and `src/utils/donationTracker.ts`, `feedbackManager.ts`: donation and feedback prompts (`DONATION_INTEGRATION.md`, `FEEDBACK_SYSTEM.md`).

## Repo notes

- Git: `main` (releases) and `develop` (integration) on github.com/kumaranindian/eazy-sniffer-pro. Work on a feature branch off `develop` and merge back through a pull request. Don't commit to `main` or `develop` directly.
- Git-ignored local files: `v_*/`, `releases/` and `*.zip`/`dist.rar` are archived release builds; don't edit them. `.backup/pre-phase1/` through `pre-phase4/` hold source copies from before the 2.0 rework.
- Debugging capture: right-click inside the API Sniffer panel → Inspect to get the panel's console. The DevTools page's own console is reached by undocking DevTools and pressing Ctrl+Shift+I on it (DevTools-on-DevTools).
