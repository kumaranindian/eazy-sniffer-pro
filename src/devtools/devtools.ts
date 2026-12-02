// DevTools page: loaded by Chrome whenever DevTools opens on a tab.
//
// Captures the inspected tab's API traffic through chrome.devtools.network, which reports what
// Chrome's own Network panel sees: real timings, sizes, headers and response bodies. It needs no
// host permissions, injects nothing into the page, and resolves relative URLs.
// Captured calls go into a CaptureStore that the API Sniffer panel reads (see captureStore.ts).

import type { ApiCall } from '../types/apiTypes';
import { getApiResourceType, harEntryToApiCall, withResponseContent } from '../capture/harToApiCall';
import { createCaptureStore, STORE_GLOBAL, STORE_READY_EVENT } from './captureStore';
import { CONSOLE_CAPTURE_SETTING, installConsoleCapture, isConsoleCaptureEnabled } from './consoleCapture';

const tabId = chrome.devtools.inspectedWindow.tabId;
const store = createCaptureStore();
(window as unknown as Record<string, unknown>)[STORE_GLOBAL] = store;

let pageUrl: string | undefined;
chrome.devtools.inspectedWindow.eval<string>('location.href', (result) => {
  if (typeof result === 'string') pageUrl = result;
});

// The same request can be reported by both getHAR() and onRequestFinished at startup.
const seen = new Set<string>();
function entryKey(entry: chrome.devtools.network.HAREntry): string {
  return `${entry.startedDateTime}|${entry.request.method}|${entry.request.url}`;
}

function handleEntry(entry: chrome.devtools.network.Request | chrome.devtools.network.HAREntry): void {
  const resourceType = getApiResourceType(entry);
  if (!resourceType) return;

  const key = entryKey(entry);
  if (seen.has(key)) return;
  seen.add(key);

  const generation = store.generation();
  const call = harEntryToApiCall(entry, { tabId, pageUrl, resourceType });
  const add = (finalCall: ApiCall) => store.add(finalCall, generation);

  const getContent = (entry as Partial<chrome.devtools.network.Request>).getContent;
  if (resourceType === 'websocket' || typeof getContent !== 'function') {
    add(call);
    return;
  }
  getContent.call(entry, (content, encoding) => add(withResponseContent(call, content, encoding)));
}

// Requests that finished between DevTools opening and this script running.
chrome.devtools.network.getHAR((harLog) => {
  for (const entry of harLog?.entries || []) handleEntry(entry);
});
chrome.devtools.network.onRequestFinished.addListener(handleEntry);

chrome.devtools.network.onNavigated.addListener((url) => {
  pageUrl = url;
  // Calls are kept across navigations; the new page needs console capture installed again.
  isConsoleCaptureEnabled().then((enabled) => {
    if (enabled) installConsoleCapture();
  });
});

isConsoleCaptureEnabled().then((enabled) => {
  if (enabled) installConsoleCapture();
});
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes[CONSOLE_CAPTURE_SETTING]?.newValue === true) {
    installConsoleCapture();
  }
});

chrome.devtools.panels.create('API Sniffer Pro', '', 'devtools/panel.html', (panel) => {
  // Hand the store to the panel window directly. The panel also looks for it among sibling
  // frames, so whichever happens first wins.
  panel.onShown.addListener((panelWindow) => {
    const target = panelWindow as unknown as Window & Record<string, unknown>;
    if (target[STORE_GLOBAL] === store) return;
    target[STORE_GLOBAL] = store;
    target.dispatchEvent(new Event(STORE_READY_EVENT));
  });
});
