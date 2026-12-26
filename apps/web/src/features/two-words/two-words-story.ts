import type { StreetSound } from "./street-sound.ts";
import type { ToyStreet } from "./toy-street.ts";
import { comesTrue, wishAt, type Answer, type Wish } from "./street-wishes.ts";
import {
  opposites,
  pairKind,
  spokenWord,
  type LineId,
  type Quality,
  type Spoken,
  type SpokenLibrary,
  type ToyId,
} from "./two-words-library.ts";

/** What the page shows beside the street. */
export interface TwoWordsView {
  readonly toy?: ToyId | undefined;
  /** The words that have done something already, so their buttons show the meaning. */
  readonly known: ReadonlySet<Quality>;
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
  /** Who said it a moment ago, when it is no longer true. */
  readonly saidBy?: ToyId;
  /** When the voice says it, in the time of the street. */
  readonly saidAt: number;
}

export interface TwoWordsStory {
  view(this: void): TwoWordsView;
  subscribe(this: void, listener: () => void): () => void;
  touch(this: void, toy: ToyId): void;
  say(this: void, quality: Quality): void;
  /** Says the sentence of the wish again. */
  hearAgain(this: void): void;
  reset(this: void): void;
}

export interface TwoWordsStoryOptions {
  readonly street: ToyStreet;
  readonly sound: Pick<StreetSound, "say" | "make" | "unlock" | "hush">;
  readonly library: SpokenLibrary;
  /** The voice of the others in the street. */
  readonly others: SpokenLibrary;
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
  others,
}: TwoWordsStoryOptions): TwoWordsStory {
  const { world } = street;
  const listeners = new Set<() => void>();
  let view: TwoWordsView = start;
  let turn = 0;
  let done = 0;
  /** When the learner's own words are over. */
  let saidUntil = 0;
  let changes = 0;
  let wishIndex = 0;
  let wish: Wish | undefined;
  let misses = 0;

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
    if (world.time >= saidUntil) sound.hush();
    sound.make("tap", 1);
  };
  /** The next word waits until the one before is said, so no word cuts off another. */
  const pause = () => Math.max(0.05, saidUntil - world.time + 0.04);
  const know = (id: Spoken["id"]) =>
    show({
      caption: view.caption.map((word) =>
        word.spoken.id === id ? { ...word, isKnown: true } : word,
      ),
    });
  const showBall = ({ toy, quality }: Answer) =>
    show({ hint: view.toy === toy ? { quality } : { toy } });
  const showHint = () => {
    if (wish !== undefined) {
      if (misses >= 2) showBall(wish.answers[0]);
      return;
    }
    const next = wishIndex === 0 ? path[done] : undefined;
    if (next !== undefined) showBall(next);
  };

  /** Somebody in the street says a sentence. The meaning shows once it has come true, or after two tries. */
  const speak = (line: LineId, speaker: ToyId, isKnown: boolean): number => {
    const spoken = spokenWord(others, line);
    const seconds = endOf(spoken);
    sound.hush();
    sound.say(spoken, 0.05);
    street.speak(speaker, seconds);
    show({ caption: [{ spoken, isKnown, saidAt: world.time + 0.05 }] });
    return seconds;
  };
  const askAgain = () => {
    if (wish === undefined) return;
    const seconds = speak(wish.line, wish.speaker, misses >= 2);
    then(seconds + 0.4, showHint);
    then(seconds + patience, () => {
      misses += 1;
      askAgain();
    });
  };
  const nextWish = () => {
    if (wish !== undefined || changes < changesBeforeWish) return;
    const next = wishAt(wishIndex);
    if (next === undefined) return;
    wish = next;
    misses = 0;
    next.prepare(street);
    show({ toy: undefined, qualities: [], caption: [], hint: {}, hasChanged: true });
    then(2.1, askAgain);
  };
  const fulfil = ({ line, thanks, speaker, enjoy }: Wish, by: ToyId, after: number) => {
    wish = undefined;
    wishIndex += 1;
    then(after, () => {
      const spoken = spokenWord(others, line);
      show({ caption: [{ spoken, isKnown: true, saidBy: speaker, saidAt: Number.NaN }] });
      then(2.6, () => {
        const more = speak(thanks, speaker, true);
        enjoy?.(street, by);
        then(more + 0.9, () => street.speak(undefined));
        then(more + 4.5, nextWish);
      });
    });
  };
  const answer = (toy: ToyId, quality: Quality, after: number) => {
    if (wish === undefined) {
      then(after + pauseBeforeWish, nextWish);
      return;
    }
    if (comesTrue(wish, toy, quality)) {
      fulfil(wish, toy, after + 1.6);
      return;
    }
    const { speaker } = wish;
    misses += 1;
    then(after + 2.2, () => {
      street.refuse(speaker);
      if (misses % 2 === 0) askAgain();
      else then(patience, askAgain);
    });
  };

  return {
    view: () => view,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    touch(toy) {
      const at = pause();
      if (at > longestPause) return;
      begin();
      const spoken = spokenWord(library, toy);
      const over = at + endOf(spoken);
      sound.say(spoken, at);
      saidUntil = world.time + over;
      street.select(toy);
      show({
        toy,
        qualities: [...world.toys[toy].qualities],
        caption: [{ spoken, isKnown: false, saidAt: world.time + at }],
        hint: {},
      });
      then(over + 0.15, () => know(toy));
      then(over + 0.3, showHint);
      then(over + patience, wish === undefined ? nextWish : askAgain);
    },
    say(quality) {
      const { toy } = view;
      const at = pause();
      if (toy === undefined || at > longestPause) return;
      const kind = pairKind(toy, quality);
      if (kind === "never") {
        begin();
        street.refuse(toy);
        then(1, showHint);
        then(patience, wish === undefined ? nextWish : askAgain);
        return;
      }
      begin();
      const [first, second] = [spokenWord(library, toy), spokenWord(library, quality)];
      const isAlone = kind === "alone";
      const secondOn = isAlone ? at + 0.05 : at + endOf(first) + 0.1;
      const secondStart = secondOn - (second.syllables[0]?.from ?? 0);
      if (!isAlone) sound.say(first, at);
      sound.say(second, secondStart);
      saidUntil = world.time + secondStart + endOf(second);
      const said = { spoken: second, isKnown: false, saidAt: world.time + secondStart };
      show({
        caption: isAlone
          ? [said]
          : [{ spoken: first, isKnown: true, saidAt: world.time + at }, said],
        hint: {},
      });
      // The thing changes also when somebody goes on at once.
      street.after(secondOn, () => {
        street.change(toy, quality);
        const known = new Set([...view.known, quality]);
        if (view.toy === toy)
          show({ qualities: [...world.toys[toy].qualities], hasChanged: true, known });
        else show({ known });
      });
      then(secondOn + 0.95, () => know(quality));
      changes += 1;
      const next = path[done];
      if (next?.toy === toy && next.quality === quality) done += 1;
      const isLongCat = toy === "cat" && quality === "long";
      then(secondOn + (isLongCat ? 6 : 3), showHint);
      answer(toy, quality, secondOn + (isLongCat ? 3.5 : 0));
    },
    hearAgain() {
      if (wish === undefined) return;
      begin();
      askAgain();
    },
    reset() {
      begin();
      wish = undefined;
      changes = 0;
      street.reset();
      view = { ...start, known: view.known, hint: {} };
      show({});
    },
  };
}

/** Somebody who taps faster than this is not heard twice, in seconds. */
const longestPause = 1.6;

/** How long the learner plays alone before somebody wants something. */
const changesBeforeWish = 3;

const pauseBeforeWish = 4.5;

/** How long somebody waits before they say it again, in seconds. */
const patience = 13;

interface PathStep {
  readonly toy: ToyId;
  readonly quality: Quality;
}

/** What the ball shows to somebody who does not know what to do. Anything else works at any time. */
const path: readonly PathStep[] = [
  { toy: "cat", quality: "long" },
  { toy: "sun", quality: "heavy" },
  { toy: "elephant", quality: "big" },
];

const start: TwoWordsView = {
  qualities: [],
  caption: [],
  hint: { toy: "cat" },
  hasChanged: false,
  known: new Set(),
};

function endOf({ syllables }: Spoken): number {
  return syllables.at(-1)?.to ?? 0.6;
}
