# API Sniffer Pro - Chrome Extension

![Users](https://img.shields.io/badge/Users-50%2B-brightgreen) ![Version](https://img.shields.io/badge/version-2.0.0-blue)

API Sniffer Pro is a Chrome DevTools panel for API traffic. It lists every fetch, XHR, WebSocket and event-stream call on a page, measures their performance, flags problems, and exports, replays or turns calls into code. It is built for developers, QA engineers and technical teams who need to understand what an app sends over the network and how fast it responds.

Built with TypeScript, React 18 and TailwindCSS (Manifest V3).

## What's new in 2.0.0

- **New capture engine.** Calls are read from Chrome DevTools' own network log (`chrome.devtools.network`). The extension no longer injects scripts into pages and no longer needs `webRequest` or per-domain permissions. It captures every API call in the tab you are inspecting, including ones made before the panel was opened, with exact timings.
- **Performance view:**
  - per-endpoint statistics (median, p95, p99, server wait, errors, sizes);
  - a waterfall timeline;
  - automatic issue detection;
  - adjustable slow and critical thresholds.
- **Sessions & compare:**
  - save captures, open them later, and share them as files;
  - compare two runs (e.g. before and after a deploy) to find endpoints that got slower or started failing.
- **Shareable HTML reports** of performance and comparisons, safe to attach to tickets (no headers, bodies or tokens).
- **Replay inside the page.** Replays run in the inspected page, with its cookies and login session.
- **Redaction:** exports and saved sessions remove auth headers, cookies, tokens and passwords by default.
- **Bug reports:** the bug report now includes console logs, and screenshots ask for permission only when you tick the Screenshot box.
- **Free plan keeps the newest calls.** It now keeps the newest 200 calls (a rolling window) instead of stopping at the first 200.

## Features

### Capture
- Fetch, XHR, WebSocket (with sent and received messages) and Server-Sent Events. Documents, images, scripts, styles and CORS preflights are filtered out.
- Request and response headers, query parameters, bodies (JSON pretty-printed; binary bodies detected), status, size, bytes transferred, HTTP version, cache hits, server IP and the initiator.
- Per-phase timings: queued, DNS, connect + TLS, send, server wait (time to first byte) and download.
- Capture keeps going across page navigations (up to 5000 calls per DevTools session).
- Optional console capture for bug reports.

### Find what you need
- Search by URL or method; filter by HTTP method and by type (Fetch, XHR, WS).
- Sort by time, duration, status or URL.
- Group by domain and/or type.
- Slow calls are highlighted in orange and red according to your thresholds.

### Performance view
- **Summary:** requests, endpoints, median and p95 response time, slow calls, error rate and data transferred.
- **Endpoints:** calls are grouped into endpoint patterns (`/users/123` and `/users/456` become `/users/:id`; GraphQL calls are split by operation name). Each endpoint shows call count, median, p95, p99, max, server wait, error rate, average size and bytes transferred. Click an endpoint to see its calls.
- **Waterfall:** a timeline of the current page, the last 30 seconds or the whole session, with each call split into its network phases.
- **Issues**, detected automatically and listed by severity:
  - server errors, client errors and requests that got no response;
  - slow endpoints (by p95), noting when the server is the bottleneck;
  - duplicate requests (the same request sent twice within a second);
  - N+1 bursts (one request per item instead of a batch call);
  - requests retried after a failure;
  - large responses, and text responses sent without compression.
- **Thresholds** for slow and critical calls, large responses and bursts, saved between sessions.

### Sessions & compare
- **Save** the current capture under a name. You can keep or drop the bodies, and secrets are redacted by default.
- **Open** a saved session in the Requests and Performance views. Live capture keeps running in the background.
- **Export and import** sessions as `.apisniffer.json` files to share them with teammates.
- **Compare** a baseline with the live capture or another session. Each endpoint is marked regressed, improved, new, removed or unchanged. Regressed means p95 grew by at least 20% and 100 ms, or the error rate by 5 points; this filters out the normal noise of browser timings.

### Reports and exports
- **HTML performance report**, optionally with a comparison. It is a single file with no scripts that you can attach to a ticket. It contains statistics and issues only: no headers, bodies or query values.
- **Bug report ZIP:**
  - HAR file, cURL commands and a summary;
  - console logs, plus a screenshot if you choose;
  - environment information;
  - sensitive values redacted.
- **Exports (PRO):** Postman Collection v2.1, OpenAPI 3.0, HAR, Markdown and raw JSON. "Redact secrets" is on by default.

### Developer tools (PRO)
- **Code generation:** cURL, JavaScript (fetch), Axios, Python (requests), Java (HttpClient), Dart (http) and Next.js.
- **Replay:** re-send a request (optionally edited) from inside the page, so it uses the page's cookies, session and CORS rules. The result appears in the list like any other call.

## Free vs PRO

| | Free | PRO |
|---|---|---|
| Capture, details, bodies, timings, WebSocket messages | ✓ | ✓ |
| Calls kept in the panel | Newest 200 | Up to 5000 |
| Search, filters, sorting, grouping | ✓ | ✓ |
| Performance view (endpoints, waterfall, issues) | ✓ | ✓ |
| Sessions, comparison, HTML reports | ✓ | ✓ |
| Bug report ZIP | ✓ | ✓ |
| Export (Postman, OpenAPI, HAR, Markdown, JSON) | | ✓ |
| Code generation | | ✓ |
| Request replay | | ✓ |

Plans: monthly, yearly, lifetime and team. See the [pricing page](https://www.avail404.com/products/api-sniffer-pro).

## Usage

1. Open DevTools (`F12`, or right-click → Inspect) on the page you want to watch.
2. Open the **API Sniffer Pro** tab.
3. Use the page. API calls appear as they finish. Calls the page made before you opened the panel are included, and you can reload the page to capture a full load.
4. Click a call to see its request, response, headers and timing.
5. Switch to **Performance** to see endpoint statistics, the waterfall and detected issues.
6. Use **Sessions & compare** to save a run and compare it with a later one.

Capture happens only in the tab DevTools is open on, and only while DevTools is open.

### License
Buy a plan on the [pricing page](https://www.avail404.com/products/api-sniffer-pro), then enter your key from the license button in the panel. The key is checked with the license server and the result is cached for 24 hours. If the server cannot be reached, a previously valid license keeps working for up to 7 days.

## Privacy

- Captured requests, responses, sessions and reports stay in your browser. Nothing you capture is sent anywhere.
- The only network calls the extension makes on its own are to the license server: the license check (your key, the extension version and your platform) and the paywall's count of remaining lifetime spots.
- No analytics and no tracking.
- Saved sessions are stored in the extension's local database and are deleted if you remove the extension. Use **Export** to keep a copy.

## Permissions

| Permission | Why |
|---|---|
| `storage` | Settings, thresholds and the cached license. |
| `tabs` | Page URL and title for bug reports. |
| `activeTab` | Screenshot of the page for bug reports. |
| `<all_urls>` (optional) | Requested only when you tick **Screenshot** in a bug report, so screenshots work from DevTools. Never requested otherwise. |

No content scripts, no `webRequest`, no host permissions at install.

## Development

```bash
npm install
npm run build    # type-check (tsc) and build to dist/
npm run watch    # rebuild on change
```

Load the extension: `chrome://extensions` → enable **Developer mode** → **Load unpacked** → select `dist/`. After rebuilding, click the reload button on the extension card and reopen DevTools.

There is no test runner; `npm run build` (strict TypeScript) is the check.

### Project structure

```
src/
├── devtools/
│   ├── devtools.ts          # Capture engine (chrome.devtools.network) and panel creation
│   ├── captureStore.ts      # In-memory call store shared with the panel
│   ├── consoleCapture.ts    # Optional console capture in the inspected page
│   ├── App.tsx              # Panel UI: Requests, Performance, Sessions & compare
│   └── components/          # perf/, sessions/, export/, license and paywall modals
├── capture/harToApiCall.ts  # HAR entry -> ApiCall conversion
├── analysis/                # Endpoint grouping, statistics, issues, waterfall, comparison, HTML report
├── sessions/                # Saved sessions (IndexedDB) and the session file format
├── exporter/                # Bug report ZIP, HAR, redaction
├── utils/                   # Exports, code generation, replay, license manager
├── background/serviceWorker.ts
└── types/
public/                      # manifest.json, popup, devtools.html, icons
backend/                     # License server (Firebase Functions + Firestore + Stripe)
```

### License backend
The license server is in `backend/`. It needs `STRIPE_WEBHOOK_SECRET` and `ADMIN_API_KEY` to be configured; see [backend/README.md](./backend/README.md). The backend URL and pricing page URL are set in `src/types/licenseTypes.ts`.

### Releasing
Bump the version in both `package.json` and `public/manifest.json`, run `npm run build`, and zip the **contents** of `dist/` (not the folder itself) into `v_<version>/dist.zip`.

## Browser compatibility

Chrome and other Chromium browsers (Edge, Brave, Opera) with Manifest V3 support.

## 💝 Support Development

If API Sniffer Pro has saved you debugging time, consider supporting its development:

- **₹250 ($3)** - [Buy me a coffee ☕](https://rzp.io/rzp/d8Wiq14)
- **₹500 ($6)** - [Support development ❤️](https://rzp.io/rzp/4M6zr10B)
- **Custom Amount** - [Choose your amount 💝](https://rzp.io/rzp/yFL4Jrj)

Donations are processed securely through Razorpay.

### Other ways to support

- 📝 [Leave a review on the Chrome Web Store](https://chromewebstore.google.com/detail/nmjlnpdkejlggndlhalhiegphjlbceni)
- 💬 [Share feedback and suggestions](https://www.avail404.com/api-sniffer-interest)
- 🐦 Share it with other developers

## License

MIT License.
