// Request Replay
//
// Replays a captured request from inside the inspected page (chrome.devtools.inspectedWindow.eval),
// so it runs with the page's origin, cookies and CORS rules, the same as the original call.
// Replaying from the extension's own page instead would send no page cookies and break relative URLs.
// The replayed request also shows up in the capture list like any other call.

import { ApiCall } from '../types/apiTypes';

export interface ReplayResult {
  success: boolean;
  response?: unknown;
  status?: number;
  statusText?: string;
  headers?: Record<string, string>;
  /** Milliseconds, measured in the page. */
  duration?: number;
  error?: string;
}

export interface ReplayModifications {
  url?: string;
  method?: string;
  headers?: Record<string, string>;
  /** Raw body text. An empty string sends no body. */
  body?: string;
}

/** Headers the browser controls; fetch() drops or rejects them, so they are not sent. */
const FORBIDDEN_HEADERS = new Set([
  'accept-charset', 'accept-encoding', 'access-control-request-headers', 'access-control-request-method',
  'connection', 'content-length', 'cookie', 'cookie2', 'date', 'dnt', 'expect', 'host', 'keep-alive',
  'origin', 'referer', 'te', 'trailer', 'transfer-encoding', 'upgrade', 'via', 'user-agent',
]);

function isSendableHeader(name: string): boolean {
  const lower = name.toLowerCase();
  return !lower.startsWith(':') && !lower.startsWith('sec-') && !lower.startsWith('proxy-') && !FORBIDDEN_HEADERS.has(lower);
}

function bodyToText(body: unknown): string | undefined {
  if (body == null || body === '') return undefined;
  return typeof body === 'string' ? body : JSON.stringify(body);
}

/** Builds the fetch() arguments for a replay. Pure, so it can be tested without a browser. */
export function buildReplayRequest(
  call: ApiCall,
  modifications: ReplayModifications = {}
): { url: string; init: RequestInit } {
  const method = (modifications.method || call.method || 'GET').toUpperCase();
  const sourceHeaders = modifications.headers ?? call.requestHeaders ?? {};

  const headers: Record<string, string> = {};
  for (const [name, value] of Object.entries(sourceHeaders)) {
    if (isSendableHeader(name)) headers[name] = String(value);
  }

  const body = modifications.body !== undefined ? bodyToText(modifications.body) : bodyToText(call.requestBody);
  const hasCookies = Object.keys(call.requestHeaders || {}).some((h) => h.toLowerCase() === 'cookie');

  const init: RequestInit = {
    method,
    headers,
    // Send cookies cross-origin only if the original request carried them.
    credentials: hasCookies ? 'include' : 'same-origin',
  };
  if (body !== undefined && method !== 'GET' && method !== 'HEAD') {
    init.body = body;
  }
  return { url: modifications.url || call.url, init };
}

const POLL_INTERVAL_MS = 100;
const TIMEOUT_MS = 60_000;

function evalInPage<T>(expression: string): Promise<{ result: T; error?: string }> {
  return new Promise((resolve) => {
    chrome.devtools.inspectedWindow.eval<T>(expression, (result, exception) => {
      if (exception && (exception.isError || exception.isException)) {
        resolve({ result, error: exception.value ? String(exception.value) : exception.description || 'Evaluation failed' });
      } else {
        resolve({ result });
      }
    });
  });
}

function parseResponseText(text: string, contentType: string | undefined): unknown {
  if (contentType?.includes('json') || /^\s*[[{]/.test(text)) {
    try {
      return JSON.parse(text);
    } catch {
      // keep text
    }
  }
  return text;
}

export class RequestReplay {
  static async replay(apiCall: ApiCall, modifications: ReplayModifications = {}): Promise<ReplayResult> {
    const { url, init } = buildReplayRequest(apiCall, modifications);
    const id = `r${Date.now()}${Math.random().toString(36).slice(2, 8)}`;

    const start = `(function () {
      var store = window.__apiSnifferReplays || (window.__apiSnifferReplays = {});
      var id = ${JSON.stringify(id)};
      store[id] = { done: false };
      var t0 = performance.now();
      fetch(${JSON.stringify(url)}, ${JSON.stringify(init)})
        .then(function (res) {
          var headers = {};
          res.headers.forEach(function (v, k) { headers[k] = v; });
          return res.text().then(function (text) {
            store[id] = { done: true, ok: true, status: res.status, statusText: res.statusText,
              headers: headers, body: text.slice(0, 5000000), duration: performance.now() - t0 };
          });
        })
        .catch(function (e) {
          store[id] = { done: true, ok: false, error: String((e && e.message) || e), duration: performance.now() - t0 };
        });
      return true;
    })()`;

    const started = await evalInPage<boolean>(start);
    if (started.error) {
      return { success: false, error: `Could not run the request in the page: ${started.error}` };
    }

    const poll = `(function () {
      var store = window.__apiSnifferReplays;
      var r = store && store[${JSON.stringify(id)}];
      if (!r || !r.done) return null;
      delete store[${JSON.stringify(id)}];
      return JSON.stringify(r);
    })()`;

    const deadline = Date.now() + TIMEOUT_MS;
    while (Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
      const { result } = await evalInPage<string | null>(poll);
      if (typeof result !== 'string') continue;

      const r = JSON.parse(result) as {
        ok: boolean; status?: number; statusText?: string; headers?: Record<string, string>;
        body?: string; duration?: number; error?: string;
      };
      if (!r.ok) {
        // A TypeError here is usually CORS or a network failure; the page console has the details.
        return { success: false, error: r.error || 'Request failed', duration: r.duration };
      }
      return {
        success: true,
        status: r.status,
        statusText: r.statusText,
        headers: r.headers,
        duration: r.duration,
        response: parseResponseText(r.body ?? '', r.headers?.['content-type']),
      };
    }
    return { success: false, error: 'No response within 60 seconds (or the page navigated away).' };
  }

  /** Replay with edited URL, method, headers or body. */
  static replayWithModifications(apiCall: ApiCall, modifications: ReplayModifications): Promise<ReplayResult> {
    return this.replay(apiCall, modifications);
  }
}
