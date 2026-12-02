// Thresholds used by the Performance view, the request list colouring and issue detection.

export interface PerfSettings {
  /** Calls slower than this are "slow" (orange). */
  slowMs: number;
  /** Calls slower than this are "critical" (red). */
  criticalMs: number;
  /** Responses larger than this (decoded bytes) are flagged as large. */
  largeResponseBytes: number;
  /** This many calls to one endpoint within burstWindowMs suggests a loop of requests (N+1). */
  burstCount: number;
  burstWindowMs: number;
  /** Identical requests (method, URL, body) closer together than this are flagged as duplicates. */
  duplicateWindowMs: number;
}

export const DEFAULT_PERF_SETTINGS: PerfSettings = {
  slowMs: 1000,
  criticalMs: 3000,
  largeResponseBytes: 1024 * 1024,
  burstCount: 10,
  burstWindowMs: 2000,
  duplicateWindowMs: 1000,
};

const STORAGE_KEY = 'perfSettings';

/** Fills gaps and fixes impossible values (e.g. critical below slow) from stored or edited settings. */
export function sanitizePerfSettings(input: Partial<PerfSettings> | undefined): PerfSettings {
  const merged = { ...DEFAULT_PERF_SETTINGS, ...(input || {}) };
  const positive = (value: unknown, fallback: number) =>
    typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback;
  const slowMs = positive(merged.slowMs, DEFAULT_PERF_SETTINGS.slowMs);
  return {
    slowMs,
    criticalMs: Math.max(slowMs, positive(merged.criticalMs, DEFAULT_PERF_SETTINGS.criticalMs)),
    largeResponseBytes: positive(merged.largeResponseBytes, DEFAULT_PERF_SETTINGS.largeResponseBytes),
    burstCount: Math.max(2, Math.round(positive(merged.burstCount, DEFAULT_PERF_SETTINGS.burstCount))),
    burstWindowMs: positive(merged.burstWindowMs, DEFAULT_PERF_SETTINGS.burstWindowMs),
    duplicateWindowMs: positive(merged.duplicateWindowMs, DEFAULT_PERF_SETTINGS.duplicateWindowMs),
  };
}

export async function loadPerfSettings(): Promise<PerfSettings> {
  try {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    return sanitizePerfSettings(result[STORAGE_KEY]);
  } catch {
    return DEFAULT_PERF_SETTINGS;
  }
}

export async function savePerfSettings(settings: PerfSettings): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY]: sanitizePerfSettings(settings) });
}

export type SpeedClass = 'ok' | 'slow' | 'critical';

export function classifyDuration(ms: number, settings: PerfSettings): SpeedClass {
  if (ms >= settings.criticalMs) return 'critical';
  if (ms >= settings.slowMs) return 'slow';
  return 'ok';
}
