// Layout for the waterfall chart: where each call starts and how its time splits into phases.
// Pure functions, no chrome.* access.

import type { ApiCall, NetworkTimings } from '../types/apiTypes';

export type WaterfallPhase = 'blocked' | 'dns' | 'connect' | 'send' | 'wait' | 'receive' | 'total';

export interface WaterfallSegment {
  phase: WaterfallPhase;
  /** ms from the call's start */
  start: number;
  length: number;
}

export interface WaterfallRow {
  call: ApiCall;
  /** ms from the first call's start */
  offset: number;
  segments: WaterfallSegment[];
}

export interface WaterfallLayout {
  /** Timestamp of the earliest call. */
  t0: number;
  /** ms from t0 to the end of the last call. */
  span: number;
  rows: WaterfallRow[];
}

// ssl is part of connect in HAR, so it is not a separate segment.
const PHASE_ORDER: Array<keyof NetworkTimings & WaterfallPhase> = ['blocked', 'dns', 'connect', 'send', 'wait', 'receive'];

export function segmentsFor(call: ApiCall): WaterfallSegment[] {
  const t = call.timings;
  if (t) {
    const segments: WaterfallSegment[] = [];
    let cursor = 0;
    for (const phase of PHASE_ORDER) {
      const value = t[phase];
      if (value > 0) {
        segments.push({ phase, start: cursor, length: value });
        cursor += value;
      }
    }
    if (segments.length > 0) return segments;
  }
  return [{ phase: 'total', start: 0, length: Math.max(0, call.duration) }];
}

export function layoutWaterfall(calls: ApiCall[]): WaterfallLayout {
  if (calls.length === 0) return { t0: 0, span: 0, rows: [] };
  const sorted = [...calls].sort((a, b) => a.timestamp - b.timestamp);
  const t0 = sorted[0].timestamp;
  let end = 0;
  const rows = sorted.map((call) => {
    const offset = call.timestamp - t0;
    end = Math.max(end, offset + Math.max(0, call.duration));
    return { call, offset, segments: segmentsFor(call) };
  });
  return { t0, span: end, rows };
}

/** Round tick positions (ms) for an axis covering `span` ms, about `target` ticks. */
export function axisTicks(span: number, target = 6): number[] {
  if (!(span > 0)) return [0];
  const raw = span / target;
  const magnitude = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= raw) ?? 10 * magnitude;
  const ticks: number[] = [];
  for (let t = 0; t <= span + 1e-9; t += step) ticks.push(Math.round(t * 1000) / 1000);
  return ticks;
}
