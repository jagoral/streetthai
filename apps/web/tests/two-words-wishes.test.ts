import { expect, test } from "vitest";
import { createToyStreet } from "../src/features/two-words/toy-street.ts";
import {
  pairKind,
  type Spoken,
  type SpokenId,
  type SpokenLibrary,
} from "../src/features/two-words/two-words-library.ts";
import { createTwoWordsStory } from "../src/features/two-words/two-words-story.ts";
import { wishAt } from "../src/features/two-words/street-wishes.ts";

const phone = { width: 390, ground: 640 };

/** Has every word, each a second long, with its id in place of its meaning. */
class EveryWord extends Map<SpokenId, Spoken> {
  override get(id: SpokenId): Spoken {
    const syllable = { spelling: id, tone: "mid", joinsNext: false, from: 0, to: 1 } as const;
    return { id, meaning: id, url: id, syllables: [syllable] };
  }
}

interface SaidWord {
  readonly from: number;
  readonly to: number;
}

function play() {
  const heard: SpokenId[] = [];
  const street = createToyStreet({
    random: () => 0.5,
    makeNoise: () => undefined,
    isCalm: false,
  });
  const library: SpokenLibrary = new EveryWord();
  const story = createTwoWordsStory({
    street,
    library,
    others: library,
    sound: {
      say: ({ id }) => void heard.push(id),
      make: () => undefined,
      unlock: () => undefined,
      hush: () => undefined,
    },
  });
  const wait = (seconds: number) => {
    for (let step = 0; step < seconds * 60; step++) street.step(1 / 60, phone);
  };
  return { heard, street, story, wait };
}

function playUntilFirstWish() {
  const game = play();
  game.story.touch("dog");
  for (const quality of ["big", "small", "big"] as const) {
    game.wait(3);
    game.story.say(quality);
  }
  game.wait(10);
  return game;
}

test("all twelve wishes come one after another, and each comes true by its answer", () => {
  const { heard, story, street, wait } = playUntilFirstWish();
  for (let index = 0; index < 12; index++) {
    const wish = wishAt(index);
    if (wish === undefined) throw new Error(`There is no wish ${index}.`);
    expect(heard.at(-1)).toBe(wish.line);
    expect(street.world.speaker?.id).toBe(wish.speaker);
    const [{ toy, quality }] = wish.answers;
    expect(pairKind(toy, quality)).not.toBe("never");
    story.touch(toy);
    wait(2);
    story.say(quality);
    wait(6.5);
    expect(heard.at(-1)).toBe(wish.thanks);
    expect(heard.at(-2)).toBe(wish.line);
    wait(9);
  }
  expect(street.world.speaker).toBeUndefined();
});

test("a wrong answer changes the street, and the sentence comes again without its meaning", () => {
  const { heard, story, wait } = playUntilFirstWish();
  story.touch("tree");
  wait(2);
  story.say("big");
  wait(5);
  expect(heard.at(-1)).toBe("so-hot-today");
  expect(story.view().caption.map(({ isKnown }) => isKnown)).toEqual([false]);
});

test("after two wrong answers the meaning shows and the ball stands on the right thing", () => {
  const { story, wait } = playUntilFirstWish();
  story.touch("tree");
  for (const quality of ["big", "small"] as const) {
    wait(2);
    story.say(quality);
    wait(5);
  }
  expect(story.view().caption.map(({ isKnown }) => isKnown)).toEqual([true]);
  expect(story.view().hint).toEqual({ toy: "sun" });
});

test("a word that is wrong Thai for a thing is never said", () => {
  const { heard, story, street, wait } = play();
  story.touch("tree");
  wait(2);
  story.say("long");
  wait(2);
  expect(heard).toEqual(["tree"]);
  expect(street.world.toys.tree.qualities.size).toBe(0);
});

test("words that are tapped fast wait for each other", () => {
  const said: SaidWord[] = [];
  const street = createToyStreet({ random: () => 0.5, makeNoise: () => undefined, isCalm: false });
  const library: SpokenLibrary = new EveryWord();
  const story = createTwoWordsStory({
    street,
    library,
    others: library,
    sound: {
      say: (_, after) =>
        void said.push({ from: street.world.time + after, to: street.world.time + after + 1 }),
      make: () => undefined,
      unlock: () => undefined,
      hush: () => expect(said.every(({ to }) => to <= street.world.time)).toBe(true),
    },
  });
  story.touch("cat");
  const words = ["big", "light", "fast", "heavy", "small", "slow"] as const;
  for (let tap = 0; tap < 40; tap++) {
    for (let step = 0; step < 9; step++) street.step(1 / 60, phone);
    story.say(words[tap % words.length] ?? "big");
  }
  expect(said.length).toBeGreaterThan(5);
  for (const [index, { from }] of said.entries())
    expect(from).toBeGreaterThanOrEqual(said[index - 1]?.to ?? 0);
});
