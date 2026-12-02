import type { ApiCall } from '../types/apiTypes';

/** Listed without its calls, so the session list stays fast however big the sessions are. */
export interface SessionMeta {
  id: string;
  name: string;
  createdAt: number;
  /** Page the capture came from (the latest call's page). */
  pageUrl?: string;
  callCount: number;
  /** Approximate stored size in bytes. */
  sizeBytes: number;
  /** Request and response bodies were kept. */
  hasBodies: boolean;
  /** Secrets were redacted before saving (always true for imported files exported with redaction). */
  redacted: boolean;
  /** Earliest and latest call timestamps. */
  firstCall?: number;
  lastCall?: number;
}

export interface SavedSession extends SessionMeta {
  calls: ApiCall[];
}
