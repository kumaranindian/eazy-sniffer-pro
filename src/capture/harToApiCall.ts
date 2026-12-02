// Converts Chrome DevTools HAR entries (chrome.devtools.network) into ApiCall records.
// Pure functions only: no chrome.* calls, so this can be unit-tested in isolation.

import type { ApiCall, ApiResourceType, NetworkTimings, WebSocketMessage } from '../types/apiTypes';
import { FormatUtils } from '../utils/format';

type HarEntry = chrome.devtools.network.HAREntry;
type HarHeader = { name: string; value: string };

/** HAR `_resourceType` values that count as API traffic. Anything else (document, script, image, preflight...) is ignored. */
const API_RESOURCE_TYPES: ReadonlySet<string> = new Set(['fetch', 'xhr', 'websocket', 'eventsource']);

/** Used only when Chrome omits `_resourceType`: content types that look like API responses. */
const API_MIME_HINTS = ['json', 'xml', 'graphql', 'protobuf', 'grpc', 'event-stream', 'x-www-form-urlencoded'];

let idCounter = 0;
function nextId(): string {
  idCounter += 1;
  return `${Date.now()}-${idCounter}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Returns the API resource type of an entry, or null if it is not API traffic. */
export function getApiResourceType(entry: HarEntry): ApiResourceType | null {
  const raw = entry._resourceType;
  if (typeof raw === 'string' && raw.length > 0) {
    const type = raw.toLowerCase();
    return API_RESOURCE_TYPES.has(type) ? (type as ApiResourceType) : null;
  }
  const mime = (entry.response?.content?.mimeType || '').toLowerCase();
  return API_MIME_HINTS.some((hint) => mime.includes(hint)) ? 'other' : null;
}

/**
 * HAR header list to a plain object.
 * Drops HTTP/2 pseudo-headers (":authority", ":path"...), which are not real headers and make
 * fetch() throw on replay. Repeated headers are joined with ", ".
 */
export function headersToRecord(headers: HarHeader[] | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  for (const { name, value } of headers || []) {
    if (!name || name.startsWith(':')) continue;
    result[name] = name in result ? `${result[name]}, ${value}` : value;
  }
  return result;
}

function phase(value: number | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : -1;
}

export function toNetworkTimings(timings: HarEntry['timings'] | undefined): NetworkTimings {
  return {
    blocked: phase(timings?.blocked),
    dns: phase(timings?.dns),
    connect: phase(timings?.connect),
    ssl: phase(timings?.ssl),
    send: phase(timings?.send),
    wait: phase(timings?.wait),
    receive: phase(timings?.receive),
  };
}

/** Parses JSON when the body looks like JSON; otherwise returns the text unchanged. */
export function parseBodyText(text: string, mimeType = ''): unknown {
  const trimmed = text.trim();
  const looksJson = mimeType.toLowerCase().includes('json') || trimmed.startsWith('{') || trimmed.startsWith('[');
  if (looksJson) {
    try {
      return JSON.parse(trimmed);
    } catch {
      // not JSON after all
    }
  }
  return text;
}

function readRequestBody(postData: HarEntry['request']['postData']): unknown {
  if (!postData) return undefined;
  if (typeof postData.text === 'string' && postData.text.length > 0) {
    return parseBodyText(postData.text, postData.mimeType);
  }
  if (Array.isArray(postData.params) && postData.params.length > 0) {
    const params: Record<string, string> = {};
    for (const p of postData.params) params[p.name] = p.value ?? (p.fileName ? `[file: ${p.fileName}]` : '');
    return params;
  }
  return undefined;
}

/** Short description of what triggered the request: the first script frame if known. */
export function describeInitiator(initiator: unknown): string | undefined {
  if (!initiator) return undefined;
  if (typeof initiator === 'string') return initiator;
  const i = initiator as {
    type?: string;
    url?: string;
    lineNumber?: number;
    stack?: { callFrames?: Array<{ url?: string; lineNumber?: number }>; parent?: unknown };
  };
  const frame = i.stack?.callFrames?.find((f) => f.url);
  if (frame?.url) return `${frame.url}:${(frame.lineNumber ?? 0) + 1}`;
  if (i.url) return i.lineNumber != null ? `${i.url}:${i.lineNumber + 1}` : i.url;
  return i.type;
}

function toWebSocketMessages(raw: unknown): WebSocketMessage[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  return raw.map((m: { type?: string; time?: number; opcode?: number; data?: string }, index) => ({
    id: `${index}`,
    // HAR websocket times are seconds since epoch
    timestamp: typeof m.time === 'number' ? Math.round(m.time * 1000) : 0,
    direction: m.type === 'send' ? 'sent' : 'received',
    data: m.data ?? '',
    type: m.opcode === 2 ? 'binary' : 'text',
  }));
}

export interface ConvertContext {
  tabId: number;
  pageUrl?: string;
  resourceType: ApiResourceType;
}

/** Builds an ApiCall from a HAR entry. The response body is added separately with withResponseContent(). */
export function harEntryToApiCall(entry: HarEntry, context: ConvertContext): ApiCall {
  const { request, response } = entry;
  const { baseUrl, path, queryParams } = FormatUtils.parseUrl(request.url);
  const transfer = response._transferSize;
  const headersSize = response.headersSize ?? -1;
  const bodySize = response.bodySize ?? -1;
  const fallbackTransfer = headersSize >= 0 && bodySize >= 0 ? headersSize + bodySize : undefined;

  const call: ApiCall = {
    id: nextId(),
    timestamp: Date.parse(entry.startedDateTime) || Date.now(),
    method: (request.method || 'GET').toUpperCase(),
    url: request.url,
    baseUrl,
    path,
    queryParams,
    requestHeaders: headersToRecord(request.headers),
    requestBody: readRequestBody(request.postData),
    responseHeaders: headersToRecord(response.headers),
    responseBody: null,
    status: response.status,
    // Chrome sets response._error (e.g. "net::ERR_CONNECTION_REFUSED") on failed requests; status is 0 then.
    statusText: response.statusText || (response as { _error?: string })._error || '',
    duration: Math.max(0, entry.time || 0),
    tabId: context.tabId,
    size: response.content?.size ?? undefined,
    transferSize: typeof transfer === 'number' ? transfer : fallbackTransfer,
    type: context.resourceType === 'websocket' ? 'websocket' : 'http',
    resourceType: context.resourceType,
    timings: toNetworkTimings(entry.timings),
    httpVersion: response.httpVersion || request.httpVersion || undefined,
    mimeType: response.content?.mimeType || undefined,
    fromCache: Boolean(entry._fromCache),
    serverIPAddress: entry.serverIPAddress || undefined,
    pageUrl: context.pageUrl,
    initiator: describeInitiator(entry._initiator),
  };

  if (context.resourceType === 'websocket') {
    call.websocketMessages = toWebSocketMessages(entry._webSocketMessages);
  }
  return call;
}

/** Returns a copy of the call with the response body from request.getContent(). */
export function withResponseContent(call: ApiCall, content: string | null | undefined, encoding: string): ApiCall {
  if (content == null || content === '') {
    return { ...call, responseBody: null };
  }
  if (encoding === 'base64') {
    return { ...call, responseBody: content, responseBodyEncoding: 'base64' };
  }
  return { ...call, responseBody: parseBodyText(content, call.mimeType) };
}
