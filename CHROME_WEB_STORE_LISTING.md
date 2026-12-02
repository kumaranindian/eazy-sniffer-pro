# Chrome Web Store Listing Content - API Sniffer Pro v2.0.0

## Extension Name
API Sniffer Pro – Monitor, Inspect & Document APIs

## Short Description / Summary (132 characters max)
This text is the `description` in `public/manifest.json`. Keep the two in sync.

Capture API calls in DevTools, find slow and failing endpoints, compare runs, and export to Postman, OpenAPI & HAR. Runs locally.

(129 characters)

## Detailed Description

**API Sniffer Pro: see, measure and share every API call your web app makes.**

API Sniffer Pro adds a panel to Chrome DevTools that lists every fetch, XHR, WebSocket and event-stream call on the page. It measures how fast each one is, points out slow and failing endpoints, and lets you save, compare, export and replay what you captured. It is built for developers, QA engineers and technical teams who need to understand what an app sends over the network.

**🆕 NEW IN 2.0**

• **New capture engine** built on Chrome DevTools' own network log. It needs no page scripts and no per-site permissions, it records exact timings, and it includes calls made before you opened the panel.
• **Performance view** with per-endpoint statistics, a waterfall timeline and automatic issue detection.
• **Sessions & compare.** Save a run and compare it with another to find endpoints that got slower or started failing after a change.
• **Shareable HTML reports** that are safe to attach to tickets.
• **Replay from inside the page**, using the page's cookies and login.
• **Secrets redacted by default** in exports and saved sessions.

**🔍 CAPTURE EVERYTHING THAT MATTERS**

• Fetch, XHR, WebSocket (with messages) and Server-Sent Events. Images, scripts and other page assets are filtered out.
• Headers, query parameters, request and response bodies, status, size, cache hits, HTTP version and initiator.
• Timing breakdown for every call: queued, DNS, connect + TLS, send, server wait and download.
• Search, filter by method and type, sort by time, duration, status or URL, and group by domain.
• Slow calls are highlighted automatically.

**📊 PERFORMANCE VIEW**

• **Endpoint statistics:** calls are grouped into endpoints (/users/123 and /users/456 count as /users/:id; GraphQL is split by operation). Each one shows median, p95 and p99 response time, server wait, error rate and payload size.
• **Waterfall:** see which calls run in parallel, which block each other, and where the time goes.
• **Issues found automatically:**
 – server errors and failed requests
 – slow endpoints, noting when the server is the bottleneck
 – duplicate requests
 – N+1 request bursts
 – retries after failures
 – oversized or uncompressed responses
• **Adjustable thresholds** for what counts as slow or critical.

**🔁 SESSIONS & COMPARISON**

• Save a capture, for example "Checkout before release 2.3", and open it again later.
• Compare a saved baseline with the live capture or another session. Regressed, improved, new and removed endpoints are marked, with the change in p95, median and error rate.
• Export a session as a file and send it to a teammate, who can import it and see every call.

**📄 REPORTS & EXPORTS**

• **HTML performance report**, optionally with a before/after comparison. It contains statistics and issues only: no headers, bodies or tokens.
• **Bug report ZIP:** HAR, cURL commands, summary, console logs, an optional screenshot and environment details, with sensitive values redacted.
• **Export (PRO):** Postman Collection v2.1, OpenAPI 3.0, HAR, Markdown and JSON.

**💻 FOR DEVELOPERS (PRO)**

• **Code generation:** cURL, JavaScript (fetch), Axios, Python, Java, Dart and Next.js.
• **Replay:** re-send any request, edited or as it was, from inside the page with its cookies and session.

**🔐 FREE vs PRO**

**Free:**
• Capture with full details, bodies and timings (newest 200 calls)
• Performance view: endpoints, waterfall, issues
• Sessions, comparison and HTML reports
• Bug report export

**PRO** (monthly, yearly, lifetime or team):
• Up to 5000 calls per session
• Export to Postman, OpenAPI, HAR, Markdown and JSON
• Code generation in 7 languages
• Request replay

**🔒 PRIVACY**

• Everything you capture stays in your browser. Requests, responses, sessions and reports are never uploaded.
• The extension contacts only its license server, to check a license key you enter.
• No analytics, no tracking.
• No content scripts and no access to sites at install. The only optional permission is requested when you choose to add a screenshot to a bug report.

**🚀 GET STARTED**

1. Install the extension.
2. Open DevTools (F12) on any page.
3. Open the "API Sniffer Pro" tab.
4. Use the page, or reload it. API calls appear as they happen.

**🎯 MADE FOR**

✅ Frontend and backend developers
✅ QA and test engineers
✅ Performance and reliability engineers
✅ Technical writers documenting APIs
✅ Anyone debugging a web app's network calls

**💝 SUPPORT DEVELOPMENT**

If API Sniffer Pro saves you time, you can support its development with a small donation from inside the extension.

---

**Keywords:** API, REST, GraphQL, HTTP, network, performance, latency, p95, waterfall, debugging, developer tools, DevTools, QA, testing, Postman, OpenAPI, Swagger, HAR, code generation, replay

## Category
Developer Tools

## Language
English

## What's New (Version 2.0.0)

• New capture engine using Chrome DevTools' network log: no page scripts, no per-site permissions, exact timings
• Performance view: endpoint statistics (median, p95, p99), waterfall timeline and automatic issue detection
• Sessions & compare: save captures, compare runs, share sessions as files
• Shareable HTML performance reports
• Replay runs inside the page with its cookies and login
• Secrets redacted by default in exports and saved sessions
• Bug reports include console logs; screenshot permission asked only when needed
• Free plan keeps the newest 200 calls instead of the first 200

## Screenshots Descriptions

Retake the screenshots for 2.0. The views and panel layout have changed.

**Screenshot 1: Requests**
Captured API calls with method, status and duration; slow calls highlighted. The details pane shows the response.

**Screenshot 2: Timing breakdown**
The Timing tab of one call: queued, DNS, connect + TLS, send, server wait and download.

**Screenshot 3: Performance – Endpoints**
Endpoint statistics with median, p95, p99, server wait and error rate, sorted by p95.

**Screenshot 4: Performance – Waterfall**
Timeline of a page load showing parallel and sequential calls and their phases.

**Screenshot 5: Performance – Issues**
Automatically detected issues: slow endpoint, duplicate requests, N+1 burst, uncompressed response.

**Screenshot 6: Compare**
A saved baseline compared with the live capture, with regressed and improved endpoints highlighted.

**Screenshot 7: Exports and code generation**
The export menu (Postman, OpenAPI, HAR) and a generated code snippet.

## Privacy Policy Summary

• Captured data stays on your device and is never uploaded
• The only network requests go to the license server, and only to validate a license key the user entered
• No analytics or tracking
• No content scripts and no host access at install; one optional permission for bug-report screenshots

Full privacy policy: [Your privacy policy URL]

## Promotional Tile Text

**Small Tile (440x280):**
API Sniffer Pro
Find slow & failing APIs

**Large Tile (920x680):**
API Sniffer Pro
API monitoring & performance in DevTools

✓ Every API call, with timings
✓ Slow endpoints & issues found for you
✓ Compare runs before and after a change
✓ Export to Postman, OpenAPI & HAR

**Marquee (1400x560):**
See every API call. Find what's slow.

API Sniffer Pro for Chrome DevTools
• Endpoint p95 & waterfall • Automatic issue detection • Compare runs • Export & replay

## Version History Note

**Version 2.0.0 - Latest**
See "What's New" above.

**Version 1.4.0**
• Donation support (Razorpay)
• Bug report export improvements
• UI and stability improvements

**Version 1.3.1**
• Console log capture fixes in bug reports
• Screenshot improvements

**Version 1.3.0**
• Bug report export
• License management improvements

## Support Email
[Your support email]

## Website
https://www.avail404.com

## Permissions Justification

For the "Privacy practices" tab of the developer dashboard.

**Single purpose:** Show the API requests made by the page being inspected in Chrome DevTools, and help developers analyse, debug and document them.

**storage:** Stores the user's settings (performance thresholds, console-capture preference) and the cached license status locally.

**tabs:** Reads the URL and title of the tab being inspected so they can be included in bug reports the user exports.

**activeTab:** Takes a screenshot of the inspected page when the user exports a bug report with a screenshot.

**Optional host permission `<all_urls>`:** Requested at runtime only when the user ticks "Screenshot" in the bug report dialog. Taking a screenshot of the visible tab from a DevTools panel needs host access to that page. It is never requested otherwise, and it is not used to read or change page content.

**Remote code:** None. All code ships in the package.

**Data usage:** Captured network data stays in the browser and is not collected or transmitted. The extension sends only the license key the user entered (plus extension version and platform) to the developer's license server to validate it.

Removed since 1.4.0: `webRequest`, content scripts, web-accessible resources and per-domain host permissions. Capture uses the `chrome.devtools.network` API, which needs no permission.
