/**
 * HAR (HTTP Archive) Generator for Bug Report Exporter
 * Converts captured API calls to HAR 1.2 format
 */

import { ApiCall } from '../types/apiTypes';
import { HARLogFull, HAREntryFull, HARRequest, HARResponse, HARNameValue, HARTimings } from '../types/exporter';
import { redactHeaders, redactBody } from './redactionUtils';

const EXTENSION_VERSION = chrome.runtime.getManifest().version;

/**
 * Convert headers object to HAR name-value array
 */
function headersToHARFormat(headers: Record<string, string>): HARNameValue[] {
  return Object.entries(headers).map(([name, value]) => ({ name, value }));
}

/**
 * Calculate headers size in bytes
 */
function calculateHeadersSize(headers: Record<string, string>): number {
  let size = 0;
  for (const [name, value] of Object.entries(headers)) {
    size += name.length + value.length + 4; // ": " and "\r\n"
  }
  return size;
}

/**
 * Calculate body size in bytes
 */
function calculateBodySize(body: unknown): number {
  if (!body) return 0;
  const bodyStr = typeof body === 'string' ? body : JSON.stringify(body);
  return new Blob([bodyStr]).size;
}

/**
 * Get MIME type from headers or body
 */
function getMimeType(headers: Record<string, string>, body: unknown): string {
  const contentType = headers['content-type'] || headers['Content-Type'] || '';
  if (contentType) {
    return contentType.split(';')[0].trim();
  }
  if (typeof body === 'object') {
    return 'application/json';
  }
  return 'text/plain';
}

/**
 * Parse query string from URL
 */
function parseQueryString(url: string): HARNameValue[] {
  try {
    const urlObj = new URL(url);
    const params: HARNameValue[] = [];
    urlObj.searchParams.forEach((value, name) => {
      params.push({ name, value });
    });
    return params;
  } catch {
    return [];
  }
}

/**
 * Convert a single ApiCall to HAR entry
 */
function apiCallToHAREntry(call: ApiCall, redact: boolean = true): HAREntryFull {
  const requestHeaders = redact
    ? redactHeaders(call.requestHeaders || {})
    : call.requestHeaders || {};

  const responseHeaders = redact
    ? redactHeaders(call.responseHeaders || {})
    : call.responseHeaders || {};

  const requestBody = redact
    ? redactBody(typeof call.requestBody === 'string' ? call.requestBody : JSON.stringify(call.requestBody))
    : (typeof call.requestBody === 'string' ? call.requestBody : JSON.stringify(call.requestBody));

  const responseBody = redact
    ? redactBody(typeof call.responseBody === 'string' ? call.responseBody : JSON.stringify(call.responseBody))
    : (typeof call.responseBody === 'string' ? call.responseBody : JSON.stringify(call.responseBody));

  const httpVersion = call.httpVersion || 'HTTP/1.1';

  const request: HARRequest = {
    method: call.method,
    url: call.url,
    httpVersion,
    cookies: [],
    headers: headersToHARFormat(requestHeaders),
    queryString: parseQueryString(call.url),
    headersSize: calculateHeadersSize(requestHeaders),
    bodySize: calculateBodySize(call.requestBody),
  };

  if (call.requestBody) {
    request.postData = {
      mimeType: getMimeType(requestHeaders, call.requestBody),
      text: requestBody || '',
    };
  }

  const response: HARResponse = {
    status: call.status,
    statusText: call.statusText || '',
    httpVersion,
    cookies: [],
    headers: headersToHARFormat(responseHeaders),
    content: {
      size: call.size ?? calculateBodySize(call.responseBody),
      mimeType: call.mimeType || getMimeType(responseHeaders, call.responseBody),
      text: responseBody || undefined,
      ...(call.responseBodyEncoding === 'base64' ? { encoding: 'base64' } : {}),
    },
    redirectURL: '',
    headersSize: calculateHeadersSize(responseHeaders),
    bodySize: call.size || calculateBodySize(call.responseBody),
  };

  const entry: HAREntryFull = {
    startedDateTime: new Date(call.timestamp).toISOString(),
    time: call.duration,
    request,
    response,
    cache: {},
    timings: toHarTimings(call),
    serverIPAddress: call.serverIPAddress,
  };

  return entry;
}

/**
 * HAR timings for a call. Uses the captured per-phase timings when available; older records
 * without them report the whole duration as server wait time.
 */
export function toHarTimings(call: ApiCall): HARTimings {
  const t = call.timings;
  if (!t) {
    return { send: 0, wait: call.duration, receive: 0 };
  }
  // send/wait/receive are required to be non-negative in HAR 1.2; the others use -1 for "not applicable".
  return {
    blocked: t.blocked,
    dns: t.dns,
    connect: t.connect,
    ssl: t.ssl,
    send: Math.max(0, t.send),
    wait: Math.max(0, t.wait),
    receive: Math.max(0, t.receive),
  };
}

/**
 * Generate HAR log from API calls
 */
export function generateHAR(
  calls: ApiCall[],
  options: { redact?: boolean; pageUrl?: string } = {}
): HARLogFull {
  const { redact = true, pageUrl } = options;

  const entries = calls.map((call) => apiCallToHAREntry(call, redact));

  const harLog: HARLogFull = {
    log: {
      version: '1.2',
      creator: {
        name: 'API Sniffer Pro',
        version: EXTENSION_VERSION,
      },
      browser: {
        name: 'Chrome',
        version: navigator.userAgent.match(/Chrome\/(\d+)/)?.[1] || 'unknown',
      },
      entries,
    },
  };

  if (pageUrl) {
    harLog.log.pages = [
      {
        startedDateTime: new Date().toISOString(),
        id: 'page_1',
        title: pageUrl,
        pageTimings: {
          onContentLoad: -1,
          onLoad: -1,
        },
      },
    ];
  }

  return harLog;
}

/**
 * Generate HAR string from API calls
 */
export function generateHARString(
  calls: ApiCall[],
  options: { redact?: boolean; pageUrl?: string; pretty?: boolean } = {}
): string {
  const { pretty = true, ...harOptions } = options;
  const har = generateHAR(calls, harOptions);
  return JSON.stringify(har, null, pretty ? 2 : undefined);
}

/**
 * Filter failed requests (status >= 400)
 */
export function filterFailedRequests(calls: ApiCall[]): ApiCall[] {
  return calls.filter((call) => call.status >= 400);
}

/**
 * Get first failed request
 */
export function getFirstFailedRequest(calls: ApiCall[]): ApiCall | undefined {
  return calls.find((call) => call.status >= 400);
}
