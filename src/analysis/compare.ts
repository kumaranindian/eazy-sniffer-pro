// Compares two sets of calls (e.g. before and after a deploy) endpoint by endpoint.
// Pure functions, no chrome.* access.

import type { ApiCall } from '../types/apiTypes';
import { PerfSettings } from './perfSettings';
import { computeEndpointStats, EndpointStats } from './stats';

export type ChangeStatus = 'regressed' | 'improved' | 'unchanged' | 'new' | 'removed' | 'too-few-calls';

export interface EndpointComparison {
  key: string;
  method: string;
  host: string;
  pathPattern: string;
  operation?: string;
  base?: EndpointStats;
  current?: EndpointStats;
  /** current p95 - base p95 in ms (when both exist) */
  p95Delta?: number;
  /** relative change of p95, e.g. 0.25 = 25% slower */
  p95Change?: number;
  medianDelta?: number;
  /** current error rate - base error rate, in percentage points (0..100) */
  errorRateDelta?: number;
  status: ChangeStatus;
  reasons: string[];
}

/** Rules for calling a change a regression. A change must pass both the relative and the absolute bar. */
export interface CompareRules {
  /** p95 must grow by at least this fraction (0.2 = 20%) ... */
  minRelativeChange: number;
  /** ... and by at least this many ms. Filters out noise on fast endpoints (12ms -> 18ms is +50% but irrelevant). */
  minAbsoluteChangeMs: number;
  /** Error rate must grow by at least this many percentage points. */
  minErrorRateDelta: number;
  /** Endpoints with fewer calls than this on either side are not judged. */
  minCalls: number;
}

export const DEFAULT_COMPARE_RULES: CompareRules = {
  minRelativeChange: 0.2,
  minAbsoluteChangeMs: 100,
  minErrorRateDelta: 5,
  minCalls: 1,
};

function judge(base: EndpointStats, current: EndpointStats, rules: CompareRules): { status: ChangeStatus; reasons: string[] } {
  if (base.count < rules.minCalls || current.count < rules.minCalls) {
    return { status: 'too-few-calls', reasons: [] };
  }
  const worse: string[] = [];
  const better: string[] = [];

  const p95Delta = current.p95 - base.p95;
  const p95Change = base.p95 > 0 ? p95Delta / base.p95 : p95Delta > 0 ? Infinity : 0;
  if (p95Delta >= rules.minAbsoluteChangeMs && p95Change >= rules.minRelativeChange) {
    worse.push(`p95 +${Math.round(p95Delta)}ms (${Number.isFinite(p95Change) ? `+${Math.round(p95Change * 100)}%` : 'new latency'})`);
  } else if (-p95Delta >= rules.minAbsoluteChangeMs && base.p95 > 0 && -p95Delta / base.p95 >= rules.minRelativeChange) {
    better.push(`p95 ${Math.round(p95Delta)}ms (${Math.round(p95Change * 100)}%)`);
  }

  const errorDelta = (current.errorRate - base.errorRate) * 100;
  if (errorDelta >= rules.minErrorRateDelta) worse.push(`errors +${errorDelta.toFixed(0)} pts`);
  else if (-errorDelta >= rules.minErrorRateDelta) better.push(`errors ${errorDelta.toFixed(0)} pts`);

  if (worse.length) return { status: 'regressed', reasons: worse };
  if (better.length) return { status: 'improved', reasons: better };
  return { status: 'unchanged', reasons: [] };
}

const STATUS_ORDER: Record<ChangeStatus, number> = {
  regressed: 0,
  new: 1,
  improved: 2,
  removed: 3,
  unchanged: 4,
  'too-few-calls': 5,
};

export function compareCalls(
  baseCalls: ApiCall[],
  currentCalls: ApiCall[],
  settings: PerfSettings,
  rules: CompareRules = DEFAULT_COMPARE_RULES
): EndpointComparison[] {
  const base = new Map(computeEndpointStats(baseCalls, settings).map((e) => [e.key, e]));
  const current = new Map(computeEndpointStats(currentCalls, settings).map((e) => [e.key, e]));
  const keys = new Set([...base.keys(), ...current.keys()]);

  const result: EndpointComparison[] = [];
  for (const key of keys) {
    const b = base.get(key);
    const c = current.get(key);
    const id = (c || b)!;
    const row: EndpointComparison = {
      key,
      method: id.method,
      host: id.host,
      pathPattern: id.pathPattern,
      operation: id.operation,
      base: b,
      current: c,
      status: 'unchanged',
      reasons: [],
    };
    if (b && c) {
      row.p95Delta = c.p95 - b.p95;
      row.p95Change = b.p95 > 0 ? row.p95Delta / b.p95 : undefined;
      row.medianDelta = c.median - b.median;
      row.errorRateDelta = (c.errorRate - b.errorRate) * 100;
      Object.assign(row, judge(b, c, rules));
    } else {
      row.status = c ? 'new' : 'removed';
    }
    result.push(row);
  }

  return result.sort(
    (a, b) =>
      STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
      Math.abs(b.p95Delta ?? 0) - Math.abs(a.p95Delta ?? 0) ||
      a.key.localeCompare(b.key)
  );
}

export interface ComparisonSummary {
  regressed: number;
  improved: number;
  unchanged: number;
  added: number;
  removed: number;
}

export function summarizeComparison(rows: EndpointComparison[]): ComparisonSummary {
  const count = (s: ChangeStatus) => rows.filter((r) => r.status === s).length;
  return {
    regressed: count('regressed'),
    improved: count('improved'),
    unchanged: count('unchanged') + count('too-few-calls'),
    added: count('new'),
    removed: count('removed'),
  };
}
