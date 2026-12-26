import type { StreetSound } from "./street-sound.ts";
import type { ToyStreet } from "./toy-street.ts";
import {
  opposites,
  spokenWord,
  type Quality,
  type Spoken,
  type SpokenLibrary,
  type ToyId,
} from "./two-words-library.ts";

/** What the page shows beside the street. */
export interface TwoWordsView {
  readonly toy?: ToyId;
  /** What the words have done to the chosen thing. */
  readonly qualities: readonly Quality[];
  /** The words that are said now, in the order in which they are said. */
  readonly caption: readonly CaptionWord[];
  /** What the ball stands on until somebody goes on. */
  readonly hint?: Hint;
  readonly hasChanged: boolean;
}

export interface Hint {
  readonly toy?: ToyId;
  readonly quality?: Quality;
}

export interface CaptionWord {
  readonly spoken: Spoken;
  /** The meaning shows only after the word has done something. */
  readonly isKnown: boolean;
  /** When the voice says it, in the time of the street. */
  readonly saidAt: number;
}

export interface TwoWordsStory {
  view(this: void): TwoWordsView;
  subscribe(this: void, listener: () => void): () => void;
  touch(this: void, toy: ToyId): void;
  say(this: void, quality: Quality): void;
  reset(this: void): void;
}

export interface TwoWordsStoryOptions {
  readonly street: ToyStreet;
  readonly sound: Pick<StreetSound, "say" | "make" | "unlock" | "hush">;
  readonly library: SpokenLibrary;
}

/** The words in the order of the buttons: the first of each pair, then their opposites. */
export const qualityOrder: readonly Quality[] = [
  ...opposites.map(([first]) => first),
  ...opposites.map(([, second]) => second),
];

export function createTwoWordsStory({
  street,
  sound,
  library,
}: TwoWordsStoryOptions): TwoWordsStory {
  const { world } = street;
  const listeners = new Set<() => void>();
  let view: TwoWordsView = start;
  let turn = 0;
  let done = 0;
  let busyUntil = 0;

  const show = (change: Partial<TwoWordsView>) => {
    view = { ...view, ...change };
    for (const listener of listeners) listener();
  };
  const then = (seconds: number, action: () => void) => {
    const asked = turn;
    street.after(seconds, () => {
      if (asked === turn) action();
    });
  };
  const begin = () => {
    turn += 1;
    sound.unlock();
    sound.hush();
    sound.make("tap", 1);
  };
  const know = (id: Spoken["id"]) =>
    show({
      caption: view.caption.map((word) =>
        word.spoken.id === id ? { ...word, isKnown: true } : word,
      ),
    });
  const showHint = () => {
    const next = path[done];
    if (next === undefined) return;
    show({ hint: view.toy === next.toy ? { quality: next.quality } : { toy: next.toy } });
  };

  return {
    view: () => view,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    touch(toy) {
      begin();
      busyUntil = 0;
      const spoken = spokenWord(library, toy);
      sound.say(spoken, 0.05);
      street.select(toy);
      show({
        toy,
        qualities: [...world.toys[toy].qualities],
        caption: [{ spoken, isKnown: false, saidAt: world.time + 0.05 }],
        hint: {},
      });
      then(endOf(spoken) + 0.15, () => know(toy));
      then(endOf(spoken) + 0.3, showHint);
    },
    say(quality) {
      const { toy } = view;
      if (toy === undefined || world.time < busyUntil) return;
      begin();
      const [first, second] = [spokenWord(library, toy), spokenWord(library, quality)];
      const secondOn = 0.05 + endOf(first) + 0.1;
      const secondStart = secondOn - (second.syllables[0]?.from ?? 0);
      sound.say(first, 0.05);
      sound.say(second, secondStart);
      busyUntil = world.time + secondOn + 0.3;
      show({
        caption: [
          { spoken: first, isKnown: true, saidAt: world.time + 0.05 },
          { spoken: second, isKnown: false, saidAt: world.time + secondStart },
        ],
        hint: {},
      });
      // The thing changes also when somebody goes on at once.
      street.after(secondOn, () => {
        street.change(toy, quality);
        if (view.toy === toy) show({ qualities: [...world.toys[toy].qualities], hasChanged: true });
      });
      then(secondOn + 0.95, () => know(quality));
      const next = path[done];
      if (next?.toy === toy && next.quality === quality) done += 1;
      then(secondOn + (toy === "cat" && quality === "long" ? 6 : 3), showHint);
    },
    reset() {
      begin();
      street.reset();
      view = { ...start, hint: {} };
      show({});
    },
  };
}

interface PathStep {
  readonly toy: ToyId;
  readonly quality: Quality;
}

/** What the ball shows to somebody who does not know what to do. Anything else works at any time. */
const path: readonly PathStep[] = [
  { toy: "cat", quality: "long" },
  { toy: "sun", quality: "heavy" },
  { toy: "sun", quality: "small" },
  { toy: "elephant", quality: "big" },
];

const start: TwoWordsView = { qualities: [], caption: [], hint: { toy: "cat" }, hasChanged: false };

function endOf({ syllables }: Spoken): number {
  return syllables.at(-1)?.to ?? 0.6;
}
