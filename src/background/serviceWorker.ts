// Background service worker.
//
// API capture happens in the DevTools page (src/devtools/devtools.ts) through
// chrome.devtools.network. This worker only handles tasks that need extension-level APIs:
// screenshots for bug reports, tab info, and feedback-form messages from the popups.
// The feedback prompt itself is a banner in the panel (App.tsx).

import { FeedbackManager } from '../utils/feedbackManager';

// Storage keys written by versions <= 1.4.0, which captured through webRequest and injected scripts.
// "history" held full request/response bodies (including auth headers) and was never read.
const LEGACY_STORAGE_KEYS = ['history', 'settings', 'allowedDomains'];

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'update') {
    chrome.storage.local.remove(LEGACY_STORAGE_KEYS).catch((error) => {
      console.error('Error removing legacy storage:', error);
    });
  }
});

async function captureTabScreenshot(tabId?: number): Promise<{ success: boolean; dataUrl?: string; error?: string }> {
  const targetTab = tabId
    ? await chrome.tabs.get(tabId)
    : (await chrome.tabs.query({ active: true, currentWindow: true }))[0];

  if (!targetTab?.id) return { success: false, error: 'No target tab found' };
  if (targetTab.url?.startsWith('chrome://') || targetTab.url?.startsWith('chrome-extension://')) {
    return { success: false, error: 'Cannot capture browser internal pages' };
  }

  // captureVisibleTab captures whatever is visible in the window, so bring the tab to the front.
  await chrome.windows.update(targetTab.windowId, { focused: true });
  await chrome.tabs.update(targetTab.id, { active: true });
  await new Promise((resolve) => setTimeout(resolve, 300));

  const dataUrl = await chrome.tabs.captureVisibleTab(targetTab.windowId, { format: 'png' });
  return { success: true, dataUrl };
}

async function getTabInfo(tabId?: number) {
  const tab = tabId
    ? await chrome.tabs.get(tabId)
    : (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
  if (!tab) return { success: false, error: 'No tab found' };
  return { success: true, data: { url: tab.url, title: tab.title, width: tab.width, height: tab.height } };
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  switch (message?.type) {
    case 'OPEN_FEEDBACK':
      FeedbackManager.openFeedbackForm();
      sendResponse({ success: true });
      return false;

    case 'FEEDBACK_SHOWN':
      FeedbackManager.markFeedbackShown()
        .then(() => sendResponse({ success: true }))
        .catch((error) => sendResponse({ success: false, error: errorMessage(error, 'Failed') }));
      return true;

    case 'FEEDBACK_DISMISSED':
      FeedbackManager.markFeedbackDismissed()
        .then(() => sendResponse({ success: true }))
        .catch((error) => sendResponse({ success: false, error: errorMessage(error, 'Failed') }));
      return true;

    case 'CAPTURE_SCREENSHOT':
      captureTabScreenshot(message.tabId)
        .then(sendResponse)
        .catch((error) => sendResponse({ success: false, error: errorMessage(error, 'Screenshot capture failed') }));
      return true;

    case 'GET_TAB_INFO':
      getTabInfo(message.tabId)
        .then(sendResponse)
        .catch((error) => sendResponse({ success: false, error: errorMessage(error, 'Failed to get tab info') }));
      return true;

    default:
      return false;
  }
});
