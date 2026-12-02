// Opt-in console capture for bug reports.
//
// Runs in the inspected page through chrome.devtools.inspectedWindow.eval, which needs no host
// permission and is not blocked by the page's Content Security Policy. It is off by default
// because wrapping console.* makes the DevTools console show this wrapper as the source line of
// each message instead of the real caller.

import type { ConsoleLogEntry } from '../types/exporter';

export const CONSOLE_CAPTURE_SETTING = 'captureConsoleLogs';

const INSTALL_SCRIPT = `(function () {
  if (window.__apiSnifferConsole) return true;
  var logs = [];
  var MAX = 500;
  function push(level, message) {
    logs.push({ timestamp: Date.now(), level: level, message: String(message).slice(0, 2000) });
    if (logs.length > MAX) logs.shift();
  }
  function fmt(a) {
    if (typeof a === 'string') return a;
    if (a instanceof Error) return a.name + ': ' + a.message;
    try { return JSON.stringify(a); } catch (e) { return String(a); }
  }
  ['log', 'info', 'warn', 'error', 'debug'].forEach(function (level) {
    var original = console[level];
    if (typeof original !== 'function') return;
    console[level] = function () {
      try { push(level, Array.prototype.map.call(arguments, fmt).join(' ')); } catch (e) {}
      return original.apply(this, arguments);
    };
  });
  window.addEventListener('error', function (e) {
    push('error', 'Uncaught ' + (e.error ? fmt(e.error) : e.message) + (e.filename ? ' (' + e.filename + ':' + e.lineno + ')' : ''));
  });
  window.addEventListener('unhandledrejection', function (e) {
    push('error', 'Unhandled promise rejection: ' + fmt(e.reason));
  });
  window.__apiSnifferConsole = { logs: logs };
  return true;
})()`;

const READ_SCRIPT = `JSON.stringify(window.__apiSnifferConsole ? window.__apiSnifferConsole.logs : null)`;

export async function isConsoleCaptureEnabled(): Promise<boolean> {
  const result = await chrome.storage.local.get(CONSOLE_CAPTURE_SETTING);
  return result[CONSOLE_CAPTURE_SETTING] === true;
}

export async function setConsoleCaptureEnabled(enabled: boolean): Promise<void> {
  await chrome.storage.local.set({ [CONSOLE_CAPTURE_SETTING]: enabled });
}

/** Installs the console wrapper in the inspected page. Safe to call repeatedly. */
export function installConsoleCapture(): void {
  chrome.devtools.inspectedWindow.eval(INSTALL_SCRIPT, (_result, exception) => {
    if (exception && (exception.isError || exception.isException)) {
      console.warn('API Sniffer: could not install console capture', exception);
    }
  });
}

/** Returns the captured entries, or null when capture is not installed in the current page. */
export function readConsoleLogs(): Promise<ConsoleLogEntry[] | null> {
  return new Promise((resolve) => {
    chrome.devtools.inspectedWindow.eval(READ_SCRIPT, (result, exception) => {
      if (exception || typeof result !== 'string') {
        resolve(null);
        return;
      }
      try {
        resolve(JSON.parse(result) as ConsoleLogEntry[] | null);
      } catch {
        resolve(null);
      }
    });
  });
}
