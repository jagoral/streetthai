/** What Play all needs to know about a word. */
export interface PlayAllWord {
  readonly id: string;
  /** How long its clip is in seconds, or `undefined` when it has no clip. Play all passes over it then. */
  readonly length: number | undefined;
}

/**
 * Where Play all stands: at a word that the fill is on its way to, that sounds, or that is the Learner's
 * turn to say. While a key is held down it aims at a word in silence.
 */
export interface PlayAllPlace {
  readonly index: number;
  readonly step: "arriving" | "sounding" | "turn" | "aiming";
  /** Whether the fill slides here from the row above, instead of fading in. */
  readonly slides: boolean;
}

export interface PlayAll {
  /** `undefined` while Play all is off. */
  readonly at: PlayAllPlace | undefined;
  /** Another number at each start of a clip, so that the same word can play twice. */
  readonly turn: number;
  /** The ids of the words whose clip did not play since the last start. */
  readonly failed: readonly string[];
  /** Whether it went through to the last word, and nothing has played since. */
  readonly hasEnded: boolean;
}

export type PlayAllEvent =
  | { readonly type: "start" | "arrived" | "heard" | "failed" | "stop" | "forget" }
  /** A tap on a row while Play all is on. */
  | { readonly type: "choose"; readonly index: number }
  /** A held key passes a row. The word sounds once it is chosen. */
  | { readonly type: "aim"; readonly index: number }
  | { readonly type: "next"; readonly slides: boolean };

export const noPlayAll: PlayAll = { at: undefined, turn: 0, failed: [], hasEnded: false };

/** What comes after `event`. An event that does not fit the place, such as a late one, changes nothing. */
export function playAllAfter(
  state: PlayAll,
  event: PlayAllEvent,
  words: readonly PlayAllWord[],
): PlayAll {
  const { at, turn, failed } = state;
  if (event.type === "start") {
    const first = wordAfter(words, -1);
    return first === undefined ? state : { ...noPlayAll, at: sounding(first), turn: turn + 1 };
  }
  if (event.type === "forget") return { ...noPlayAll, turn };
  if (at === undefined) return state;
  switch (event.type) {
    case "stop":
      return { ...state, at: undefined };
    case "choose":
      return { ...withAnotherTry(state, event.index, words), at: sounding(event.index) };
    case "aim":
      return { ...state, at: { index: event.index, step: "aiming", slides: false } };
    case "arrived":
      return at.step === "arriving"
        ? { ...withAnotherTry(state, at.index, words), at: { ...at, step: "sounding" } }
        : state;
    case "heard":
      return at.step === "sounding" ? { ...state, at: { ...at, step: "turn" } } : state;
    case "failed": {
      const id = words[at.index]?.id;
      if (at.step !== "sounding" || id === undefined) return state;
      return goOn({ ...state, failed: [...failed, id] }, at.index, false, words);
    }
    case "next":
      return at.step === "turn" ? goOn(state, at.index, event.slides, words) : state;
  }
}

/** The next word with a clip after `index`, or `undefined` after the last one. */
export function wordAfter(words: readonly PlayAllWord[], index: number): number | undefined {
  const next = words.findIndex(({ length }, at) => at > index && length !== undefined);
  return next === -1 ? undefined : next;
}

/** How long the Learner has to say a word, in ms: as long as the word and one second more, but at least two. */
export function pauseAfter(length: number): number {
  return Math.max(2000, length * 1000 + 1000);
}

/** The line under the words once Play all is through, when it passed over some of them. */
export function passedOver(
  { hasEnded, failed }: PlayAll,
  words: readonly PlayAllWord[],
): string | undefined {
  const count = failed.length + words.filter(({ length }) => length === undefined).length;
  if (!hasEnded || count === 0) return undefined;
  return `${count} ${count === 1 ? "word" : "words"} did not play.`;
}

/** The clip of the word at `index` starts, so an earlier failure of it does not count any more. */
function withAnotherTry(
  { turn, failed, ...state }: PlayAll,
  index: number,
  words: readonly PlayAllWord[],
): PlayAll {
  const id = words[index]?.id;
  return { ...state, turn: turn + 1, failed: failed.filter((one) => one !== id) };
}

function sounding(index: number): PlayAllPlace {
  return { index, step: "sounding", slides: false };
}

function goOn(
  state: PlayAll,
  index: number,
  slides: boolean,
  words: readonly PlayAllWord[],
): PlayAll {
  const next = wordAfter(words, index);
  return next === undefined
    ? { ...state, at: undefined, hasEnded: true }
    : { ...state, at: { index: next, step: "arriving", slides } };
}
