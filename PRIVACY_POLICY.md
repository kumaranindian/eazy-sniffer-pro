# Privacy Policy - API Sniffer Pro

**Last Updated: December 2, 2026** (version 2.0.0)

## Introduction

API Sniffer Pro ("we", "our", or "the extension") is committed to protecting your privacy. This Privacy Policy explains how the extension handles information when you use it.

## Summary

Everything the extension captures stays in your browser. The only data that leaves your device is a license key you choose to enter, which is sent to our license server to check it.

## Information We Do NOT Collect

API Sniffer Pro does NOT:
- Collect personal information
- Track your browsing history
- Upload captured requests, responses, sessions or reports
- Use analytics or tracking tools
- Share or sell any information to third parties

## Information Handled Locally

### 1. Captured API Requests
- URLs, methods, headers, request and response bodies, status codes, timings and sizes of fetch, XHR, WebSocket and event-stream requests
- WebSocket messages

**Which pages:** Only the browser tab you are inspecting with Chrome DevTools, and only while DevTools is open with the extension's panel.
**Storage:** In memory. It is discarded when you close DevTools or click "Clear".

### 2. Console Logs (optional)
If you enable "Capture console", the console output of the inspected page is kept in that page's memory so it can be added to a bug report you export. It is discarded when the page is closed or reloaded.

### 3. Saved Sessions (optional)
If you save a session, the captured calls are stored in the extension's local database (IndexedDB) on your device. Secrets such as authorization headers, cookies, tokens and passwords are removed before saving unless you choose otherwise.
**Retention:** Until you delete the session or uninstall the extension.

### 4. Settings and License
- Settings: performance thresholds and the console-capture preference
- License key, validation status and plan type, if you enter a license

**Storage:** Chrome's local extension storage (`chrome.storage.local`).

### 5. Files You Export
Exports, bug reports, session files and HTML reports are saved as files on your computer only when you ask for them. What you do with these files is up to you. Exports redact secrets by default.

## Data Sent Over the Network

### License validation
When you enter a PRO license key, and once a day after that to keep it current:
- **Sent:** License key, extension version, platform (e.g. "Win32")
- **Received:** Validation status, plan type, expiry and features
- **Server:** `https://us-central1-fournotfouraaps.cloudfunctions.net/api` (Google Cloud Functions / Firebase), over HTTPS

The upgrade screen also asks the same server how many lifetime licenses are left. No data about you is sent with that request.

No captured network data is ever sent to this server or anywhere else.

## Permissions Explained

| Permission | Purpose |
|---|---|
| `storage` | Saves your settings and license status on your device. |
| `tabs` | Reads the URL and title of the inspected tab to include in bug reports you export. |
| `activeTab` | Takes a screenshot of the inspected page when you export a bug report with a screenshot. |
| `<all_urls>` (optional) | Requested only when you tick "Screenshot" in the bug report dialog. Capturing the visible tab from a DevTools panel needs it. It is not used to read or change page content. You can revoke it at any time in Chrome's extension settings. |

Network capture uses Chrome's DevTools API (`chrome.devtools.network`), which needs no permission. The extension uses no content scripts and does not use `webRequest`.

## Third-Party Services

### License server
- **Provider:** Google Cloud Functions and Firestore (Firebase)
- **Purpose:** License validation
- **Data:** License key, extension version, platform
- **Privacy policy:** https://firebase.google.com/support/privacy

### Payments and donations
Purchases are made on our website and processed by Stripe. Donations are processed by Razorpay. These happen outside the extension: the extension only opens the payment page. We never see or store your payment card details.

## Data Security

- Captured data never leaves your device unless you export it yourself.
- License validation uses HTTPS.
- Exports and saved sessions remove authorization headers, cookies, tokens and passwords by default.

## Data Deletion

- **Captured calls:** Click "Clear" or close DevTools.
- **Saved sessions:** Delete them in "Sessions & compare".
- **Everything:** Uninstall the extension. This removes its settings, license and saved sessions.

## Children's Privacy

API Sniffer Pro is not intended for children under 13. We do not knowingly collect information from children.

## Your Rights

You can view and delete all locally stored data at any time, as described above. For questions about data held by the license server (your license key and plan), contact us.

## Changes to This Policy

We may update this Privacy Policy. Changes will be posted here with a new "Last Updated" date.

## Contact Us

**Email:** [Your support email]
**Website:** https://www.avail404.com

## Compliance

This extension is designed to comply with the Chrome Web Store Developer Program Policies, including the Limited Use requirements for user data.
