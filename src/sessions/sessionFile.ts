// Building sessions and reading/writing the shareable session file (.apisniffer.json).
// Pure functions, no chrome.* access.

import type { ApiCall } from '../types/apiTypes';
import type { SavedSession, SessionMeta } from './sessionTypes';
import { redactApiCall } from '../exporter/redactionUtils';

export const SESSION_FILE_FORMAT = 'api-sniffer-session';
export const SESSION_FILE_VERSION = 1;

export interface BuildSessionOptions {
  name: string;
  /** Keep request and response bodies (bigger, but needed to inspect payloads later). */
  includeBodies: boolean;
  /** Remove auth headers, cookies, tokens and passwords. */
  redact: boolean;
  now?: number;
  id?: string;
}

function stripBodies(call: ApiCall): ApiCall {
  const { requestBody: _req, responseBody: _res, responseBodyEncoding: _enc, websocketMessages: _ws, ...rest } = call;
  return rest;
}

function newId(now: number): string {
  return `s_${now.toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function approximateSize(calls: ApiCall[]): number {
  // UTF-16 string length is close enough to the stored/exported size for a size hint.
  return JSON.stringify(calls).length;
}

export function buildSession(calls: ApiCall[], options: BuildSessionOptions): SavedSession {
  const now = options.now ?? Date.now();
  let stored = calls.map((c) => (options.includeBodies ? c : stripBodies(c)));
  if (options.redact) stored = stored.map((c) => redactApiCall(c));
  const timestamps = stored.map((c) => c.timestamp);
  const latest = stored.reduce<ApiCall | undefined>((a, c) => (!a || c.timestamp > a.timestamp ? c : a), undefined);
  return {
    id: options.id ?? newId(now),
    name: options.name.trim() || `Session ${new Date(now).toLocaleString()}`,
    createdAt: now,
    pageUrl: latest?.pageUrl,
    callCount: stored.length,
    sizeBytes: approximateSize(stored),
    hasBodies: options.includeBodies,
    redacted: options.redact,
    firstCall: timestamps.length ? Math.min(...timestamps) : undefined,
    lastCall: timestamps.length ? Math.max(...timestamps) : undefined,
    calls: stored,
  };
}

export function metaOf(session: SavedSession): SessionMeta {
  const { calls: _calls, ...meta } = session;
  return meta;
}

export function serializeSession(session: SavedSession, extensionVersion: string): string {
  return JSON.stringify({
    format: SESSION_FILE_FORMAT,
    version: SESSION_FILE_VERSION,
    exportedAt: new Date().toISOString(),
    extensionVersion,
    session,
  });
}

function isCall(value: unknown): value is ApiCall {
  const c = value as ApiCall;
  return (
    !!c &&
    typeof c === 'object' &&
    typeof c.id === 'string' &&
    typeof c.url === 'string' &&
    typeof c.method === 'string' &&
    typeof c.timestamp === 'number' &&
    typeof c.status === 'number' &&
    typeof c.duration === 'number'
  );
}

/**
 * Reads a session file. Throws an Error with a user-readable message when the file is not a
 * session file. The session gets a new id so importing the same file twice does not clash.
 */
export function parseSessionFile(text: string, now = Date.now()): SavedSession {
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('This file is not valid JSON.');
  }
  if (!data || data.format !== SESSION_FILE_FORMAT) {
    throw new Error('This is not an API Sniffer session file.');
  }
  if (typeof data.version !== 'number' || data.version > SESSION_FILE_VERSION) {
    throw new Error('This session file was made by a newer version of API Sniffer. Update the extension to open it.');
  }
  const s = data.session;
  if (!s || !Array.isArray(s.calls)) throw new Error('The session file has no calls.');
  const calls: ApiCall[] = s.calls.filter(isCall);
  if (calls.length === 0 && s.calls.length > 0) throw new Error('The calls in this session file are not readable.');

  const rebuilt = buildSession(calls, {
    name: typeof s.name === 'string' ? s.name : 'Imported session',
    includeBodies: s.hasBodies !== false,
    redact: false, // keep the file as the sender exported it
    now,
  });
  return {
    ...rebuilt,
    createdAt: typeof s.createdAt === 'number' ? s.createdAt : now,
    redacted: s.redacted === true,
    pageUrl: typeof s.pageUrl === 'string' ? s.pageUrl : rebuilt.pageUrl,
  };
}

/** "checkout-flow" -> "checkout-flow.apisniffer.json"; strips characters not allowed in file names. */
export function sessionFileName(name: string): string {
  const safe = name.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '-').replace(/-+/g, '-').slice(0, 80) || 'session';
  return `${safe}.apisniffer.json`;
}
