// Detects common API performance and reliability problems in captured calls.
// Pure functions, no chrome.* access.

import type { ApiCall } from '../types/apiTypes';
import { endpointOf } from './endpoints';
import { PerfSettings } from './perfSettings';
import { EndpointStats, isFailed, isTimedRequest } from './stats';
import { FormatUtils } from '../utils/format';

export type IssueKind =
  | 'slow-endpoint'
  | 'server-errors'
  | 'client-errors'
  | 'network-failures'
  | 'duplicate'
  | 'burst'
  | 'retry'
  | 'large-response'
  | 'uncompressed';

export type Severity = 'high' | 'medium' | 'low';

export interface Insight {
  id: string;
  kind: IssueKind;
  severity: Severity;
  title: string;
  detail: string;
  endpointKey?: string;
  callIds: string[];
}

const SEVERITY_ORDER: Record<Severity, number> = { high: 0, medium: 1, low: 2 };

/** Text formats that should normally be compressed when large. */
const COMPRESSIBLE = /json|text\/|javascript|xml|graphql|csv|html/i;
const COMPRESSION_MIN_BYTES = 10 * 1024;

function header(headers: Record<string, string> | undefined, name: string): string | undefined {
  if (!headers) return undefined;
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) if (k.toLowerCase() === lower) return v;
  return undefined;
}

function bodyKey(body: unknown): string {
  if (body == null) return '';
  return typeof body === 'string' ? body : JSON.stringify(body);
}

const ms = (value: number) => FormatUtils.formatDuration(value);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function endpointInsights(endpoints: EndpointStats[], settings: PerfSettings): Insight[] {
  const out: Insight[] = [];
  for (const e of endpoints) {
    if (e.p95 >= settings.slowMs) {
      const critical = e.p95 >= settings.criticalMs;
      out.push({
        id: `slow:${e.key}`,
        kind: 'slow-endpoint',
        severity: critical ? 'high' : 'medium',
        title: `Slow endpoint: ${e.key}`,
        detail:
          `95% of ${plural(e.count, 'call')} finished within ${ms(e.p95)} (median ${ms(e.median)}, max ${ms(e.max)}). ` +
          `Threshold: ${ms(critical ? settings.criticalMs : settings.slowMs)}.` +
          (e.medianWait !== undefined && e.medianWait >= e.median * 0.7
            ? ` Most of the time is server wait (median ${ms(e.medianWait)}), so look at the backend.`
            : ''),
        endpointKey: e.key,
        callIds: e.callIds,
      });
    }
  }
  return out;
}

function errorInsights(calls: ApiCall[]): Insight[] {
  const groups = new Map<string, { kind: IssueKind; key: string; calls: ApiCall[] }>();
  for (const call of calls) {
    if (!isFailed(call)) continue;
    const kind: IssueKind = call.status === 0 ? 'network-failures' : call.status >= 500 ? 'server-errors' : 'client-errors';
    const key = endpointOf(call).key;
    const groupKey = `${kind}|${key}`;
    const group = groups.get(groupKey);
    if (group) group.calls.push(call);
    else groups.set(groupKey, { kind, key, calls: [call] });
  }

  const out: Insight[] = [];
  for (const { kind, key, calls: group } of groups.values()) {
    const statuses = Array.from(new Set(group.map((c) => (c.status === 0 ? c.statusText || 'no response' : String(c.status)))));
    const label =
      kind === 'server-errors' ? 'Server errors' : kind === 'client-errors' ? 'Client errors' : 'Requests failed without a response';
    out.push({
      id: `${kind}:${key}`,
      kind,
      severity: kind === 'client-errors' ? 'medium' : 'high',
      title: `${label}: ${key}`,
      detail: `${plural(group.length, 'call')} failed (${statuses.slice(0, 4).join(', ')}${statuses.length > 4 ? ', …' : ''}).`,
      endpointKey: key,
      callIds: group.map((c) => c.id),
    });
  }
  return out;
}

/** Same method + URL + body sent again within duplicateWindowMs: usually a double fetch in the frontend. */
function duplicateInsights(calls: ApiCall[], settings: PerfSettings): Insight[] {
  const byRequest = new Map<string, ApiCall[]>();
  for (const call of calls) {
    const key = `${call.method} ${call.url} ${bodyKey(call.requestBody)}`;
    const list = byRequest.get(key);
    if (list) list.push(call);
    else byRequest.set(key, [call]);
  }

  const out: Insight[] = [];
  for (const list of byRequest.values()) {
    if (list.length < 2) continue;
    list.sort((a, b) => a.timestamp - b.timestamp);
    const dupes = new Set<ApiCall>();
    for (let i = 1; i < list.length; i++) {
      if (list[i].timestamp - list[i - 1].timestamp <= settings.duplicateWindowMs) {
        dupes.add(list[i - 1]);
        dupes.add(list[i]);
      }
    }
    if (dupes.size === 0) continue;
    const first = list[0];
    out.push({
      id: `duplicate:${first.method} ${first.url}`,
      kind: 'duplicate',
      severity: 'medium',
      title: `Duplicate requests: ${first.method} ${first.path || first.url}`,
      detail:
        `${plural(dupes.size, 'identical request')} sent within ${ms(settings.duplicateWindowMs)} of each other. ` +
        `This is often a component fetching twice (e.g. a React effect running twice) or a missing cache.`,
      endpointKey: endpointOf(first).key,
      callIds: Array.from(dupes).map((c) => c.id),
    });
  }
  return out;
}

/** Many calls to one endpoint (different URLs) in a short window: a request per item (N+1 pattern). */
function burstInsights(calls: ApiCall[], settings: PerfSettings): Insight[] {
  const byEndpoint = new Map<string, ApiCall[]>();
  for (const call of calls) {
    const key = endpointOf(call).key;
    const list = byEndpoint.get(key);
    if (list) list.push(call);
    else byEndpoint.set(key, [call]);
  }

  const out: Insight[] = [];
  for (const [key, list] of byEndpoint) {
    if (list.length < settings.burstCount) continue;
    list.sort((a, b) => a.timestamp - b.timestamp);
    // Sliding window: find the largest group of calls that started within burstWindowMs.
    let best = { start: 0, end: -1 };
    let start = 0;
    for (let end = 0; end < list.length; end++) {
      while (list[end].timestamp - list[start].timestamp > settings.burstWindowMs) start++;
      if (end - start > best.end - best.start) best = { start, end };
    }
    const burst = list.slice(best.start, best.end + 1);
    if (burst.length < settings.burstCount) continue;
    const distinctUrls = new Set(burst.map((c) => c.url)).size;
    // Many calls to the same URL are covered by the duplicate check; a burst is many different ids.
    if (distinctUrls < Math.ceil(settings.burstCount / 2)) continue;
    const span = burst[burst.length - 1].timestamp - burst[0].timestamp;
    out.push({
      id: `burst:${key}`,
      kind: 'burst',
      severity: 'medium',
      title: `Many calls in a burst: ${key}`,
      detail:
        `${burst.length} calls (${distinctUrls} different URLs) within ${ms(span)}. ` +
        `This looks like one request per item (an N+1 pattern); a batch or list endpoint would need one call.`,
      endpointKey: key,
      callIds: burst.map((c) => c.id),
    });
  }
  return out;
}

/** A failed call (no response, 5xx or 429) followed by the same request soon after. */
function retryInsights(calls: ApiCall[]): Insight[] {
  const RETRY_WINDOW_MS = 10_000;
  const sorted = [...calls].sort((a, b) => a.timestamp - b.timestamp);
  const retried = new Map<string, Set<ApiCall>>();
  for (let i = 0; i < sorted.length; i++) {
    const failed = sorted[i];
    if (!(failed.status === 0 || failed.status >= 500 || failed.status === 429)) continue;
    for (let j = i + 1; j < sorted.length; j++) {
      const next = sorted[j];
      if (next.timestamp - failed.timestamp > RETRY_WINDOW_MS) break;
      if (next.method === failed.method && next.url === failed.url) {
        const key = endpointOf(failed).key;
        const set = retried.get(key) || new Set<ApiCall>();
        set.add(failed);
        set.add(next);
        retried.set(key, set);
        break;
      }
    }
  }
  return Array.from(retried, ([key, set]) => ({
    id: `retry:${key}`,
    kind: 'retry' as const,
    severity: 'medium' as const,
    title: `Retried after failure: ${key}`,
    detail: `${plural(set.size, 'call')} include failures followed by a retry of the same request within 10s. Retries hide errors from users but add latency and load.`,
    endpointKey: key,
    callIds: Array.from(set).map((c) => c.id),
  }));
}

function sizeInsights(calls: ApiCall[], settings: PerfSettings): Insight[] {
  const large = new Map<string, ApiCall[]>();
  const uncompressed = new Map<string, ApiCall[]>();
  for (const call of calls) {
    const size = call.size ?? 0;
    const key = endpointOf(call).key;
    if (size >= settings.largeResponseBytes) {
      const list = large.get(key);
      if (list) list.push(call);
      else large.set(key, [call]);
    }
    const mime = call.mimeType || header(call.responseHeaders, 'content-type') || '';
    if (
      !call.fromCache &&
      call.status >= 200 && call.status < 300 &&
      size >= COMPRESSION_MIN_BYTES &&
      COMPRESSIBLE.test(mime) &&
      !header(call.responseHeaders, 'content-encoding')
    ) {
      const list = uncompressed.get(key);
      if (list) list.push(call);
      else uncompressed.set(key, [call]);
    }
  }

  const out: Insight[] = [];
  for (const [key, list] of large) {
    const biggest = Math.max(...list.map((c) => c.size ?? 0));
    out.push({
      id: `large:${key}`,
      kind: 'large-response',
      severity: biggest >= settings.largeResponseBytes * 5 ? 'high' : 'medium',
      title: `Large responses: ${key}`,
      detail: `${plural(list.length, 'response')} over ${FormatUtils.formatBytes(settings.largeResponseBytes)} (largest ${FormatUtils.formatBytes(biggest)}). Consider pagination or returning fewer fields.`,
      endpointKey: key,
      callIds: list.map((c) => c.id),
    });
  }
  for (const [key, list] of uncompressed) {
    const total = list.reduce((sum, c) => sum + (c.size ?? 0), 0);
    out.push({
      id: `uncompressed:${key}`,
      kind: 'uncompressed',
      severity: 'low',
      title: `Responses not compressed: ${key}`,
      detail: `${plural(list.length, 'text response')} (${FormatUtils.formatBytes(total)} in total) were sent without Content-Encoding. Enabling gzip or brotli on the server usually cuts JSON size by 70–90%.`,
      endpointKey: key,
      callIds: list.map((c) => c.id),
    });
  }
  return out;
}

/** All issues found in the calls, most severe first. */
export function detectIssues(calls: ApiCall[], endpoints: EndpointStats[], settings: PerfSettings): Insight[] {
  const timed = calls.filter(isTimedRequest);
  const insights = [
    ...errorInsights(timed),
    ...endpointInsights(endpoints, settings),
    ...duplicateInsights(timed, settings),
    ...burstInsights(timed, settings),
    ...retryInsights(timed),
    ...sizeInsights(timed, settings),
  ];
  return insights.sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || b.callIds.length - a.callIds.length
  );
}
