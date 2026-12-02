// In-memory store of captured API calls for one DevTools window.
//
// The store is created by the DevTools page (devtools.ts), which Chrome loads as soon as DevTools
// opens, so calls are captured even before the API Sniffer panel is opened. The panel (App.tsx)
// reads the same object: both pages are frames of the same DevTools window and share an origin.

import type { ApiCall } from '../types/apiTypes';

export type CaptureEvent = { type: 'added'; call: ApiCall } | { type: 'cleared' };

export interface CaptureStore {
  getCalls(): ApiCall[];
  subscribe(listener: (event: CaptureEvent) => void): () => void;
  clear(): void;
}

export interface WritableCaptureStore extends CaptureStore {
  add(call: ApiCall, generation: number): void;
  /** Changes on every clear(); lets async work started before a clear be dropped. */
  generation(): number;
}

/** Keeps memory bounded on long test sessions; the oldest calls are dropped first. */
export const MAX_STORED_CALLS = 5000;

/** Property under which the DevTools page exposes the store on its own window and on the panel window. */
export const STORE_GLOBAL = '__apiSnifferCaptureStore';
/** Dispatched on the panel window when the DevTools page hands the store over. */
export const STORE_READY_EVENT = 'api-sniffer-store-ready';

export function createCaptureStore(): WritableCaptureStore {
  let calls: ApiCall[] = [];
  let gen = 0;
  const listeners = new Set<(event: CaptureEvent) => void>();

  const emit = (event: CaptureEvent) => {
    for (const listener of Array.from(listeners)) {
      try {
        listener(event);
      } catch (error) {
        // A listener from a closed panel window can throw; drop it so it cannot break capture.
        console.warn('API Sniffer: removing failing capture listener', error);
        listeners.delete(listener);
      }
    }
  };

  return {
    getCalls: () => calls.slice(),
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    clear() {
      gen += 1;
      calls = [];
      emit({ type: 'cleared' });
    },
    add(call, generation) {
      if (generation !== gen) return;
      calls.push(call);
      if (calls.length > MAX_STORED_CALLS) {
        calls = calls.slice(calls.length - MAX_STORED_CALLS);
      }
      emit({ type: 'added', call });
    },
    generation: () => gen,
  };
}

/**
 * Finds the store from the panel window. Tries the panel's own window (set by the DevTools page
 * on panel.onShown), then the sibling frames of the DevTools window. Frames of other extensions
 * are cross-origin and throw on access; those are skipped.
 */
export function findCaptureStore(): CaptureStore | undefined {
  const own = (window as unknown as Record<string, unknown>)[STORE_GLOBAL];
  if (own) return own as CaptureStore;
  try {
    const frames = window.top?.frames;
    if (!frames) return undefined;
    for (let i = 0; i < frames.length; i++) {
      try {
        const store = (frames[i] as unknown as Record<string, unknown>)[STORE_GLOBAL];
        if (store) return store as CaptureStore;
      } catch {
        // cross-origin frame
      }
    }
  } catch {
    // window.top not reachable
  }
  return undefined;
}
