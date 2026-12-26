import type { Street } from "./street-world.ts";
import type { StreetSound } from "./street-sound.ts";
import {
  animals,
  type Animal,
  type Quality,
  type Spoken,
  type SpokenLibrary,
} from "./two-words-library.ts";

/** What the page shows beside the street. */
export interface TwoWordsView {
  readonly animals: readonly Animal[];
  readonly qualities: readonly Quality[];
  readonly animal?: Animal;
  readonly quality?: Quality;
  /** The words that are said now, in the order in which they are said. */
  readonly caption: readonly CaptionWord[];
  /** The word that the ball stands on until somebody picks one. */
  readonly hint?: Animal | Quality;
  readonly isWaiting: boolean;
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
  pickAnimal(animal: Animal): void;
  pickQuality(quality: Quality): void;
}

export interface TwoWordsStoryOptions {
  readonly street: Street;
  readonly sound: Pick<StreetSound, "say" | "make" | "unlock" | "hush">;
  readonly library: SpokenLibrary;
}

export function createTwoWordsStory({
  street,
  sound,
  library,
}: TwoWordsStoryOptions): TwoWordsStory {
  let view: TwoWordsView = {
    animals: ["cat"],
    qualities: [],
    caption: [],
    hint: "cat",
    isWaiting: false,
  };
  const listeners = new Set<() => void>();
  const tried = new Set<Animal | Quality>();
  let turn = 0;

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
  const known = (...ids: readonly (Animal | Quality)[]) =>
    show({
      caption: view.caption.map((word) =>
        ids.some((id) => id === word.spoken.id) ? { ...word, isKnown: true } : word,
      ),
    });
  const nextHint = () => {
    const offered = [...view.qualities, ...view.animals];
    const hint = offered.find((id) => !tried.has(id));
    const { hint: _, ...rest } = view;
    view = rest;
    show(hint === undefined ? {} : { hint });
  };
  const begin = () => {
    turn += 1;
    sound.unlock();
    sound.hush();
    sound.make("tap", 1);
    const { hint: _, ...rest } = view;
    view = rest;
  };

  const say = (animal: Animal, quality: Quality | undefined, isNew: "animal" | "quality") => {
    const [first] = [library[animal]];
    const start = 0.06;
    sound.say(first, start);
    const firstOn = start + (first.syllables[0]?.from ?? 0);
    if (quality === undefined) {
      show({ caption: [{ spoken: first, isKnown: false, saidAt: street.world.time + start }] });
      return { firstOn, secondOn: firstOn, end: start + (first.syllables.at(-1)?.to ?? 0.6) };
    }
    const second = library[quality];
    const offset = start + (first.syllables.at(-1)?.to ?? 0.6) + 0.1;
    const secondStart = offset - (second.syllables[0]?.from ?? 0);
    sound.say(second, secondStart);
    show({
      caption: [
        { spoken: first, isKnown: isNew === "quality", saidAt: street.world.time + start },
        { spoken: second, isKnown: isNew === "animal", saidAt: street.world.time + secondStart },
      ],
    });
    return { firstOn, secondOn: offset, end: secondStart + (second.syllables.at(-1)?.to ?? 0.6) };
  };

  return {
    view: () => view,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    pickAnimal(animal) {
      if (view.isWaiting) return;
      const isFirst = view.animal === undefined;
      const isSame = view.animal === animal;
      begin();
      tried.add(animal);
      show({ animal, isWaiting: true });
      const { firstOn, end } = say(animal, view.quality, "animal");
      then(firstOn, () => {
        if (isFirst) street.wake();
        else if (isSame) street.poke("animal");
        else street.turnInto(animal);
      });
      then(firstOn + 0.5, () => known(animal));
      then(end + 0.25, () => show({ isWaiting: false }));
      then(isFirst ? end + 0.5 : 3.2, () => {
        if (isFirst) show({ qualities: firstQualities });
        nextHint();
      });
    },
    pickQuality(quality) {
      const { animal, isWaiting } = view;
      if (isWaiting || animal === undefined) return;
      begin();
      tried.add(quality);
      show({ quality, isWaiting: true });
      const { secondOn, end } = say(animal, quality, "quality");
      then(secondOn, () => street.become(quality));
      then(secondOn + shownAfter[quality], () => known(quality));
      then(end + 0.5, () => show({ isWaiting: false }));
      then(secondOn + (quality === "long" ? 6.6 : 3.4), () => {
        const count = view.qualities.filter((id) => tried.has(id)).length;
        if (count >= 2) show({ animals });
        if (count >= 3) show({ qualities: allQualities });
        nextHint();
      });
    },
  };
}

const firstQualities = ["big", "long", "small", "light"] as const satisfies readonly Quality[];

const allQualities = [
  ...firstQualities,
  "heavy",
  "fast",
  "slow",
] as const satisfies readonly Quality[];

/** How many seconds after its word the thing has happened. */
const shownAfter: Readonly<Record<Quality, number>> = {
  big: 1.7,
  small: 0.9,
  long: 1.9,
  light: 1.2,
  heavy: 1.1,
  fast: 1,
  slow: 1.4,
};
