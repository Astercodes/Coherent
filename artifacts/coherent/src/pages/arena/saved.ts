import type { ScoreBreakdown, SessionConfig, SessionMessage } from "./types";

/**
 * Past sessions live in this browser. There are no accounts, so this is what keeps
 * them private to the person who had them, and what survives the server restarting.
 */
export type SavedSession = {
  key: string;
  /** The arena it belongs to: an ArenaCategory id, "custom" for scenarios people describe. */
  arenaId: string;
  config: SessionConfig;
  messages: SessionMessage[];
  maxExchanges: number;
  /** Seconds spent in the scene. */
  elapsed: number;
  /** The characters have closed the scene, so there is nothing to carry on. */
  ended: boolean;
  scores: ScoreBreakdown | null;
  startedAt: number;
  updatedAt: number;
};

export const SAVED_SESSIONS = ["arena-saved-sessions"];

const STORE = "sessions";
let opened: Promise<IDBDatabase> | undefined;

const settle = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("The browser's storage failed."));
  });

function open() {
  opened ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("coherent-arena", 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "key" });
    request.onsuccess = () => {
      // The browser can close it, such as when someone clears the site's data.
      request.result.onclose = () => { opened = undefined; };
      resolve(request.result);
    };
    request.onerror = () => reject(request.error ?? new Error("The browser's storage failed."));
  }).catch((error: unknown) => { opened = undefined; throw error; });
  return opened;
}

const store = async (mode: IDBTransactionMode) => (await open()).transaction(STORE, mode).objectStore(STORE);

/** Newest first. Empty where the browser won't store anything. */
export async function listSessions(): Promise<SavedSession[]> {
  try {
    const all = await settle((await store("readonly")).getAll() as IDBRequest<SavedSession[]>);
    return all.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export async function saveSession(session: SavedSession) {
  await settle((await store("readwrite")).put(session));
  // Asks the browser not to clear this when it runs short of space.
  void navigator.storage?.persist?.().catch(() => false);
}

export const deleteSession = async (key: string) => { await settle((await store("readwrite")).delete(key)); };

export const repliesIn = (messages: SessionMessage[]) => messages.filter((m) => m.role === "user").length;

export const canContinue = (s: SavedSession) => !s.scores && !s.ended && repliesIn(s.messages) < s.maxExchanges;
