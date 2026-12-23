import { array, assert, constantFrom, double, property } from "fast-check";
import { expect, test } from "vitest";
import {
  createContentCatalog,
  syllableAt,
  voices,
  type Syllable,
  type SyllableMoment,
} from "../index.ts";

const catalog = createContentCatalog("user-testing");
const [phrases, prices, dishes] = await Promise.all([
  catalog.listPhrases(),
  catalog.listPrices(),
  catalog.listDishes(),
]);
const packLines = voices
  .flatMap((voice) => [
    ...phrases.flatMap((card) => [
      card.lines[voice],
      ...card.replyVariants.map((reply) => reply.lines[voice]),
    ]),
    ...prices.map((item) => item.lines[voice]),
    ...dishes.map((dish) => dish.sentences[voice]),
  ])
  .flatMap((line) => (line === undefined ? [] : [line.syllables]));

test("a long vowel gets twice the time of a short one", () => {
  const syllables = packLine("pèt nɔ́ɔi nɔ̀i kráp");

  expect(syllableAt(syllables, { position: 0, length: 5 })).toEqual({ index: 0, progress: 0 });
  expect(syllableAt(syllables, { position: 0.5, length: 5 })).toEqual({ index: 0, progress: 0.5 });
  expect(syllableAt(syllables, { position: 1, length: 5 })).toEqual({ index: 1, progress: 0 });
  expect(syllableAt(syllables, { position: 2, length: 5 })).toEqual({ index: 1, progress: 0.5 });
  expect(syllableAt(syllables, { position: 3, length: 5 })).toEqual({ index: 2, progress: 0 });
  expect(syllableAt(syllables, { position: 5, length: 5 })).toEqual({ index: 3, progress: 1 });
});

test.each([
  [
    "doubled vowels, with the tone mark on the first letter",
    "pûut cháa cháa nɔ̀i kráp",
    [2, 2, 2, 1, 1],
  ],
  ["ʉʉ is long, e and a are short", "pâa sèt rʉ̌ʉ yang kráp", [2, 1, 2, 1, 1]],
  ["the offglide iu is short", "pàt sii íu mǔu nʉ̀ng jaan kráp", [1, 2, 1, 2, 1, 2, 1]],
  ["short offglides ai and ao", "an níi tâo rài kráp", [1, 2, 1, 1, 1]],
  ["long offglides aai, əəi and ɛɛ", "sà gɛɛn dtrong níi dâai ləəi kráp", [1, 2, 1, 2, 2, 2, 1]],
  [
    "the diphthong ua is long without a doubled letter",
    "kɔ̌ɔ nám bplào kùat nʉng kráp",
    [2, 1, 1, 2, 1, 1],
  ],
  ["the diphthong ʉa", "gǔai dtǐao rʉa mǔu nʉ̀ng chaam kráp", [2, 2, 2, 2, 1, 2, 1]],
  ["the offglide uai", "gèp dtang dûai kráp", [1, 1, 2, 1]],
  ["the offglide iao", "kâang nâa líao sáai ná kráp", [2, 2, 2, 2, 1, 1]],
  ["the offglide ʉai", "nʉ̀ai mái", [2, 1]],
])("shares the clip by vowel length: %s", (_rule, soundSpelling, shares) => {
  const syllables = packLine(soundSpelling);
  const length = shares.reduce((sum, share) => sum + share, 0);

  const starts = shares.map((_share, index) =>
    shares.slice(0, index).reduce((sum, share) => sum + share, 0),
  );

  expect(starts.map((position) => syllableAt(syllables, { position, length }))).toEqual(
    shares.map((_share, index) => ({ index, progress: 0 })),
  );
});

test("over any line, the shares fill the clip and the voice only moves forward", () => {
  const line = array(constantFrom(...packLines.flat()), { minLength: 1, maxLength: 16 });
  const length = double({ min: 0.2, max: 20, noNaN: true });

  assert(
    property(line, length, (syllables, clipLength) => {
      const samples = momentsAcross(syllables, clipLength);

      const indexes = samples.map((sample) => sample.index);
      expect(indexes).toEqual(indexes.toSorted((a, b) => a - b));
      expect(samples.every(({ progress }) => progress >= 0 && progress <= 1)).toBe(true);
      const shares = syllables.map((_syllable, index) => measuredShare(samples, index));
      const covered = shares.reduce((sum, share) => sum + share, 0);
      expect(covered / clipLength).toBeCloseTo(1, 6);
    }),
    { seed: 99 },
  );
});

test("a position outside the clip counts as its nearest end", () => {
  const syllables = packLine("dâai kráp");

  expect(syllableAt(syllables, { position: -1, length: 3 })).toEqual({ index: 0, progress: 0 });
  expect(syllableAt(syllables, { position: 4, length: 3 })).toEqual({ index: 1, progress: 1 });
});

test("a line without syllables has no moment", () => {
  expect(syllableAt([], { position: 1, length: 3 })).toBeUndefined();
});

interface Sample extends SyllableMoment {
  readonly position: number;
}

function momentsAcross(syllables: readonly Syllable[], length: number): readonly Sample[] {
  const steps = 200;
  return Array.from({ length: steps + 1 }, (_value, step) => {
    const position = (length * step) / steps;
    const moment = syllableAt(syllables, { position, length });
    if (moment === undefined) throw new Error(`no syllable at ${position} of ${length}`);
    return { ...moment, position };
  });
}

function measuredShare(samples: readonly Sample[], index: number): number {
  const inside = samples.filter((sample) => sample.index === index);
  const first = inside.at(0);
  const last = inside.at(-1);
  if (first === undefined || last === undefined) throw new Error(`syllable ${index} was skipped`);
  return (last.position - first.position) / (last.progress - first.progress);
}

function packLine(soundSpelling: string): readonly Syllable[] {
  const line = packLines.find((syllables) => spelled(syllables) === soundSpelling);
  if (line === undefined) throw new Error(`the pack has no line ${soundSpelling}`);
  return line;
}

function spelled(syllables: readonly Syllable[]): string {
  return syllables.map((syllable) => syllable.soundSpelling).join(" ");
}
