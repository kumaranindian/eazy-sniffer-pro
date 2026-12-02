// Per-endpoint performance statistics. Pure functions, no chrome.* access.

import type { ApiCall } from '../types/apiTypes';
import { endpointOf } from './endpoints';
import { PerfSettings } from './perfSettings';

/**
 * Percentile with linear interpolation between closest ranks (same as numpy's default).
 * `sorted` must be sorted ascending. p is 0..100. Returns NaN for an empty list.
 */
export function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return NaN;
  if (sorted.length === 1) return sorted[0];
  const rank = (Math.min(100, Math.max(0, p)) / 100) * (sorted.length - 1);
  const lower = Math.floor(rank);
  const upper = Math.ceil(rank);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (rank - lower);
}

/** A call counts as failed when it got no response (status 0) or an HTTP error (>= 400). */
export function isFailed(call: ApiCall): boolean {
  return call.status === 0 || call.status >= 400;
}

/**
 * Calls whose duration means "request time". WebSockets and event streams stay open for the whole
 * connection, so their duration is not a response time and would distort the statistics.
 */
export function isTimedRequest(call: ApiCall): boolean {
  return call.type !== 'websocket' && call.resourceType !== 'websocket' && call.resourceType !== 'eventsource';
}

export interface EndpointStats {
  key: string;
  method: string;
  host: string;
  pathPattern: string;
  operation?: string;
  count: number;
  errorCount: number;
  /** 0..1 */
  errorRate: number;
  min: number;
  median: number;
  p95: number;
  p99: number;
  max: number;
  avg: number;
  /** Median server wait (time to first byte), when timing data exists. */
  medianWait?: number;
  /** Average decoded response size in bytes, when known. */
  avgSize?: number;
  /** Sum of bytes transferred over the network. */
  totalTransfer: number;
  slowCount: number;
  criticalCount: number;
  firstSeen: number;
  lastSeen: number;
  callIds: string[];
  statusCounts: Record<string, number>;
}

function average(values: number[]): number | undefined {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : undefined;
}

export function computeEndpointStats(calls: ApiCall[], settings: PerfSettings): EndpointStats[] {
  const groups = new Map<string, { id: ReturnType<typeof endpointOf>; calls: ApiCall[] }>();
  for (const call of calls) {
    if (!isTimedRequest(call)) continue;
    const id = endpointOf(call);
    const group = groups.get(id.key);
    if (group) group.calls.push(call);
    else groups.set(id.key, { id, calls: [call] });
  }

  const result: EndpointStats[] = [];
  for (const { id, calls: group } of groups.values()) {
    const durations = group.map((c) => c.duration).sort((a, b) => a - b);
    const waits = group
      .map((c) => c.timings?.wait)
      .filter((w): w is number => typeof w === 'number' && w >= 0)
      .sort((a, b) => a - b);
    const sizes = group.map((c) => c.size).filter((s): s is number => typeof s === 'number' && s >= 0);
    const errorCount = group.filter(isFailed).length;
    const statusCounts: Record<string, number> = {};
    for (const c of group) {
      const bucket = c.status === 0 ? 'failed' : `${Math.floor(c.status / 100)}xx`;
      statusCounts[bucket] = (statusCounts[bucket] || 0) + 1;
    }
    const timestamps = group.map((c) => c.timestamp);

    result.push({
      key: id.key,
      method: id.method,
      host: id.host,
      pathPattern: id.pathPattern,
      operation: id.operation,
      count: group.length,
      errorCount,
      errorRate: errorCount / group.length,
      min: durations[0],
      median: percentile(durations, 50),
      p95: percentile(durations, 95),
      p99: percentile(durations, 99),
      max: durations[durations.length - 1],
      avg: average(durations)!,
      medianWait: waits.length ? percentile(waits, 50) : undefined,
      avgSize: average(sizes),
      totalTransfer: group.reduce((sum, c) => sum + (c.fromCache ? 0 : c.transferSize || 0), 0),
      slowCount: group.filter((c) => c.duration >= settings.slowMs).length,
      criticalCount: group.filter((c) => c.duration >= settings.criticalMs).length,
      firstSeen: Math.min(...timestamps),
      lastSeen: Math.max(...timestamps),
      callIds: group.map((c) => c.id),
      statusCounts,
    });
  }
  return result;
}

export interface SessionSummary {
  requestCount: number;
  endpointCount: number;
  errorCount: number;
  errorRate: number;
  median: number;
  p95: number;
  slowCount: number;
  totalTransfer: number;
}

export function summarize(calls: ApiCall[], endpoints: EndpointStats[], settings: PerfSettings): SessionSummary {
  const timed = calls.filter(isTimedRequest);
  const durations = timed.map((c) => c.duration).sort((a, b) => a - b);
  const errorCount = timed.filter(isFailed).length;
  return {
    requestCount: timed.length,
    endpointCount: endpoints.length,
    errorCount,
    errorRate: timed.length ? errorCount / timed.length : 0,
    median: percentile(durations, 50),
    p95: percentile(durations, 95),
    slowCount: timed.filter((c) => c.duration >= settings.slowMs).length,
    totalTransfer: timed.reduce((sum, c) => sum + (c.fromCache ? 0 : c.transferSize || 0), 0),
  };
}
