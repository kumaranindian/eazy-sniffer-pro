// Groups calls by endpoint: /users/123 and /users/456 are the same endpoint, "GET api.x.com/users/:id".
// Pure functions, no chrome.* access.

import type { ApiCall } from '../types/apiTypes';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NUMERIC = /^\d+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const HEX_ID = /^[0-9a-f]{12,}$/i; // Mongo ObjectIds, hashes
const TOKEN_CHARS = /^[A-Za-z0-9_-]+$/;

/** Replaces the variable part of one path segment with a placeholder, or returns it unchanged. */
export function normalizeSegment(segment: string): string {
  if (segment === '') return segment;
  if (NUMERIC.test(segment)) return ':id';
  if (UUID.test(segment)) return ':uuid';
  if (DATE.test(segment)) return ':date';
  if (HEX_ID.test(segment) && /\d/.test(segment)) return ':hash';
  if (segment.includes('@')) return ':email';
  // Long mixed letter+digit strings are generated ids or tokens, not route names.
  if (segment.length >= 20 && TOKEN_CHARS.test(segment) && /\d/.test(segment) && /[A-Za-z]/.test(segment)) {
    return ':token';
  }
  return segment;
}

/** "/users/123/orders/" -> "/users/:id/orders" */
export function normalizePath(path: string): string {
  const trimmed = path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
  return trimmed.split('/').map(normalizeSegment).join('/') || '/';
}

function graphqlOperation(call: ApiCall): string | undefined {
  if (!/graphql/i.test(call.path)) return undefined;
  const body = call.requestBody as { operationName?: unknown } | undefined;
  if (body && typeof body === 'object' && typeof body.operationName === 'string' && body.operationName) {
    return body.operationName;
  }
  const fromQuery = call.queryParams?.operationName;
  return fromQuery || undefined;
}

function hostOf(call: ApiCall): string {
  try {
    return new URL(call.url).host;
  } catch {
    return call.baseUrl.replace(/^\w+:\/\//, '');
  }
}

export interface EndpointId {
  /** Stable key: "GET api.example.com/users/:id" (plus " #Operation" for GraphQL). */
  key: string;
  method: string;
  host: string;
  pathPattern: string;
  operation?: string;
}

export function endpointOf(call: ApiCall): EndpointId {
  const method = call.method.toUpperCase();
  const host = hostOf(call);
  const pathPattern = normalizePath(call.path || '/');
  const operation = graphqlOperation(call);
  const key = `${method} ${host}${pathPattern}${operation ? ` #${operation}` : ''}`;
  return { key, method, host, pathPattern, operation };
}
