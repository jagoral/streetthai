import type { Voice } from "@streetthai/content";
import type { PoliteParticle, StreetThaiDb } from "@streetthai/db";
import type { SettingStorage } from "../audio/click-sounds-setting.ts";
import type { OpenOptions } from "./use-street-thai-db.ts";

/** What this device knows about the Learner's polite word. */
export interface LearnerVoice {
  /** The voice of the chosen polite word. `undefined` until one is chosen. */
  readonly voice: Voice | undefined;
  /** Whether the Learner has gone past the landing page, so that `/` is Home. */
  readonly hasStarted: boolean;
  /** Whether the device has answered, or took too long. Until then `voice` may still appear. */
  readonly isKnown: boolean;
}

/**
 * The one owner of the Learner's voice in this tab. It answers at once from two marks in the browser's
 * storage, and saves the polite word in the database. Only what somebody presses in this tab marks the
 * start, never a change that the database reports.
 */
export interface LearnerVoiceStore {
  read(this: void): LearnerVoice;
  /** Calls `listener` after each change. The first call also reads the saved word. */
  subscribe(this: void, listener: () => void): () => void;
  /** Chooses the polite word on any screen of the app, which also marks the start. */
  choose(voice: Voice): void;
  /**
   * Chooses the polite word on the landing page. A choice made before the saved word is known waits for it:
   * the last one counts, and only if no word was saved.
   */
  chooseFirst(voice: Voice): void;
  start(): void;
  /** Reads the marks again, for a page that another tab, or the browser's Back, has left behind. */
  refresh(this: void): void;
}

export interface LearnerVoiceStoreOptions {
  readonly open: (options?: OpenOptions) => Promise<{ readonly db: PoliteWordDb }>;
  /** When the browser blocks it, a choice lasts until the app closes. */
  readonly openStorage: () => SettingStorage;
  readonly sleep: (ms: number) => Promise<void>;
}

/** What the store needs of the device's database. */
export interface PoliteWordDb extends Pick<StreetThaiDb, "politeParticle" | "savePoliteParticle"> {
  readonly learnerSettings: { subscribeChanges(onChange: () => void): unknown };
}

/** The marks, which the page also reads before the app runs (`politeMark`). */
export const startedKey = "streetthai.started.v1";
export const politeWordKey = "streetthai.polite-word.v1";

/** How long a first choice waits for the saved word. */
export const SAVED_WORD_WAIT_MS = 1_000;

/** The server, and the first render in the browser, know nothing about the Learner. */
export const unknownLearner: LearnerVoice = {
  voice: undefined,
  hasStarted: false,
  isKnown: false,
};

/** Maps a persisted `PoliteParticle` preference (`"krap"` / `"ka"`) to its content `Voice`. */
export function voiceForPoliteParticle(particle: PoliteParticle): Voice {
  return voiceByPoliteParticle[particle];
}

/** Maps a content `Voice` (`"male"` / `"female"`) to its persisted `PoliteParticle` preference. */
export function politeParticleForVoice(voice: Voice): PoliteParticle {
  return politeParticleByVoice[voice];
}

export function createLearnerVoiceStore({
  open,
  openStorage,
  sleep,
}: LearnerVoiceStoreOptions): LearnerVoiceStore {
  const listeners = new Set<() => void>();
  let state: LearnerVoice | undefined;
  let isUnsaved = false;
  let choices = 0;
  let waiting: Voice | undefined;
  let isLoading = false;

  function read(): LearnerVoice {
    if (state === undefined) {
      const kept = readMarks(openStorage);
      isUnsaved = kept.isUnsaved;
      state = {
        voice: kept.voice,
        hasStarted: kept.hasStarted,
        isKnown: kept.hasStarted || kept.voice !== undefined,
      };
    }
    return state;
  }

  function change(next: Partial<LearnerVoice>): void {
    state = { ...read(), ...next };
    if (next.hasStarted === true) mark(startedKey, "1");
    for (const listener of listeners) listener();
  }

  function mark(key: string, value: string): void {
    try {
      openStorage().setItem(key, value);
    } catch {
      return;
    }
  }

  function take(voice: Voice, next: Partial<LearnerVoice> = {}): void {
    isUnsaved = true;
    waiting = undefined;
    choices += 1;
    mark(politeWordKey, `${politeParticleForVoice(voice)}*`);
    change({ ...next, voice, isKnown: true });
    void save(voice, choices);
  }

  async function save(voice: Voice, choice: number): Promise<void> {
    try {
      const { db } = await open();
      await db.savePoliteParticle(politeParticleForVoice(voice));
    } catch {
      return;
    }
    if (choice !== choices) return;
    isUnsaved = false;
    if (readMarks(openStorage).voice === voice) mark(politeWordKey, politeParticleForVoice(voice));
  }

  function answer(saved: Voice | undefined): void {
    const { voice } = read();
    if (voice !== undefined && (isUnsaved || saved === undefined)) take(voice);
    else if (voice !== undefined) follow(saved);
    else if (saved !== undefined) {
      waiting = undefined;
      mark(politeWordKey, politeParticleForVoice(saved));
      change({ voice: saved, hasStarted: true, isKnown: true });
    } else goOn();
  }

  function goOn(): void {
    if (waiting !== undefined) take(waiting);
    else if (!read().isKnown) change({ isKnown: true });
  }

  function follow(saved: Voice | undefined): void {
    if (isUnsaved || saved === undefined || saved === read().voice) return;
    if (!readMarks(openStorage).isUnsaved) mark(politeWordKey, politeParticleForVoice(saved));
    change({ voice: saved });
  }

  async function load(): Promise<void> {
    void sleep(SAVED_WORD_WAIT_MS).then(goOn);
    try {
      const { db } = await open({ canWait: true });
      const saved = () => {
        const particle = db.politeParticle();
        return particle === undefined ? undefined : voiceForPoliteParticle(particle);
      };
      db.learnerSettings.subscribeChanges(() => follow(saved()));
      answer(saved());
    } catch {
      goOn();
    }
  }

  return {
    read,
    subscribe(listener) {
      listeners.add(listener);
      if (!isLoading) {
        isLoading = true;
        void load();
      }
      return () => listeners.delete(listener);
    },
    choose: (voice) => take(voice, { hasStarted: true }),
    chooseFirst(voice) {
      if (read().isKnown) take(voice);
      else waiting = voice;
    },
    start: () => change({ hasStarted: true }),
    refresh() {
      const now = read();
      const kept = readMarks(openStorage);
      const voice = isUnsaved ? now.voice : (kept.voice ?? now.voice);
      const hasStarted = now.hasStarted || kept.hasStarted;
      if (voice === now.voice && hasStarted === now.hasStarted) return;
      change({ voice, hasStarted, isKnown: true });
    },
  };
}

interface Marks {
  readonly voice: Voice | undefined;
  /** Whether the database did not confirm the word yet. */
  readonly isUnsaved: boolean;
  readonly hasStarted: boolean;
}

function readMarks(openStorage: () => SettingStorage): Marks {
  try {
    const storage = openStorage();
    const word = storage.getItem(politeWordKey) ?? "";
    const isUnsaved = word.endsWith("*");
    const voice = voiceOfMark.get(isUnsaved ? word.slice(0, -1) : word);
    return { voice, isUnsaved, hasStarted: storage.getItem(startedKey) !== null };
  } catch {
    return { voice: undefined, isUnsaved: false, hasStarted: false };
  }
}

const voiceByPoliteParticle = {
  krap: "male",
  ka: "female",
} as const satisfies Readonly<Record<PoliteParticle, Voice>>;

const politeParticleByVoice = {
  male: "krap",
  female: "ka",
} as const satisfies Readonly<Record<Voice, PoliteParticle>>;

const voiceOfMark: ReadonlyMap<string, Voice> = new Map(Object.entries(voiceByPoliteParticle));
