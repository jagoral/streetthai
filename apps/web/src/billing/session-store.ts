import * as z from "zod/mini";

/**
 * Signed-in Learner identity and bearer token persisted on the device.
 */
export interface LearnerSession {
  readonly learnerId: string;
  readonly email: string;
  readonly token: string;
}

/**
 * Minimal key-value storage backing `SessionStore`.
 */
export interface SessionStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Reactive session store compatible with `useSyncExternalStore`.
 */
export interface SessionStore {
  /** The same object until the storage holds another session, which can also be one from another tab. */
  read(): LearnerSession | null;
  write(session: LearnerSession | null): void;
  /** Tells everybody who listens that another tab may have written. */
  refresh(): void;
  subscribe(listener: () => void): () => void;
}

/** Where a session is kept, in the area of its owner. */
export const sessionKey = "streetthai.session.v1";

/**
 * Creates a session store backed by `storage` (defaults to an in-memory map).
 */
export function createSessionStore(storage?: SessionStorage): SessionStore {
  const backing = storage ?? createMemoryStorage();
  const listeners = new Set<() => void>();
  let text = backing.getItem(sessionKey);
  let cached: LearnerSession | null = parseStoredSession(text);
  const tell = () => {
    for (const listener of listeners) listener();
  };

  return {
    read() {
      const now = backing.getItem(sessionKey);
      if (now !== text) {
        text = now;
        cached = parseStoredSession(now);
      }
      return cached;
    },
    write(session) {
      cached = session;
      if (session === null) {
        backing.removeItem(sessionKey);
      } else {
        backing.setItem(sessionKey, JSON.stringify(session));
      }
      text = backing.getItem(sessionKey);
      tell();
    },
    refresh: tell,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/**
 * Creates a browser session store backed by `localStorage` when running on the client. When the browser
 * blocks it, a session lasts until the app closes.
 */
export function createBrowserSessionStore(
  openStorage: () => SessionStorage = () => window.localStorage,
): SessionStore {
  if (typeof window === "undefined") {
    return createSessionStore();
  }
  try {
    return createSessionStore(openStorage());
  } catch {
    return createSessionStore();
  }
}

/**
 * Notes what the owner has learned, and calls `end` in the same moment. A tap in another tab could otherwise come in
 * between. When it cannot note anything, it notes that only the owner may be asked about the area, and then calls `end`.
 */
export type NoteLast = (end: () => void) => Promise<void>;

/**
 * Ends a session that the server no longer knows. All requests that hear of it come here, because `noteLast` must note
 * what its owner has learned: later, nobody could tell that from what the next person learns. Where the browser refuses
 * every note, the session stays, and the next request that hears of it tries again. One that began meanwhile stays too.
 * `mark` is called with the session in the same moment, before it goes.
 */
export async function endSession(
  session: Pick<SessionStore, "read" | "write">,
  token: string,
  noteLast: NoteLast = async (end) => end(),
  mark: (ended: LearnerSession) => void = () => {},
): Promise<void> {
  const lasting = () => {
    const now = session.read();
    return now?.token === token ? now : undefined;
  };
  if (lasting() === undefined) return;
  await noteLast(() => {
    const ended = lasting();
    if (ended === undefined) return;
    mark(ended);
    session.write(null);
  }).catch(() => undefined);
}

const learnerSessionSchema = z.object({
  learnerId: z.string().check(z.minLength(1)),
  email: z.string().check(z.minLength(1)),
  token: z.string().check(z.minLength(1)),
});

export function parseStoredSession(raw: string | null): LearnerSession | null {
  if (raw === null) {
    return null;
  }
  try {
    const parsed = learnerSessionSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function createMemoryStorage(): SessionStorage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    removeItem: (key) => {
      values.delete(key);
    },
  };
}
