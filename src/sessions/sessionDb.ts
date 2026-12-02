// Saved sessions live in the extension origin's IndexedDB (not chrome.storage, which is capped
// at about 10 MB). Metadata and calls are kept in separate stores so listing sessions never
// loads the calls.

import type { SavedSession, SessionMeta } from './sessionTypes';
import { metaOf } from './sessionFile';

const DB_NAME = 'api-sniffer-sessions';
const DB_VERSION = 1;
const META = 'meta';
const CALLS = 'calls';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(META)) db.createObjectStore(META, { keyPath: 'id' });
        if (!db.objectStoreNames.contains(CALLS)) db.createObjectStore(CALLS, { keyPath: 'id' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        dbPromise = null;
        reject(request.error);
      };
    });
  }
  return dbPromise;
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
  });
}

function result<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function listSessions(): Promise<SessionMeta[]> {
  const db = await openDb();
  const all = await result(db.transaction(META).objectStore(META).getAll() as IDBRequest<SessionMeta[]>);
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

export async function getSession(id: string): Promise<SavedSession | null> {
  const db = await openDb();
  const tx = db.transaction([META, CALLS]);
  const [meta, calls] = await Promise.all([
    result(tx.objectStore(META).get(id) as IDBRequest<SessionMeta | undefined>),
    result(tx.objectStore(CALLS).get(id) as IDBRequest<{ id: string; calls: SavedSession['calls'] } | undefined>),
  ]);
  return meta && calls ? { ...meta, calls: calls.calls } : null;
}

export async function saveSession(session: SavedSession): Promise<void> {
  const db = await openDb();
  const tx = db.transaction([META, CALLS], 'readwrite');
  tx.objectStore(META).put(metaOf(session));
  tx.objectStore(CALLS).put({ id: session.id, calls: session.calls });
  await done(tx);
}

export async function renameSession(id: string, name: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(META, 'readwrite');
  const store = tx.objectStore(META);
  const meta = await result(store.get(id) as IDBRequest<SessionMeta | undefined>);
  if (meta) store.put({ ...meta, name: name.trim() || meta.name });
  await done(tx);
}

export async function deleteSession(id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction([META, CALLS], 'readwrite');
  tx.objectStore(META).delete(id);
  tx.objectStore(CALLS).delete(id);
  await done(tx);
}
