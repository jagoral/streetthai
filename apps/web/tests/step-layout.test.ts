import type { LoadedBuildUp, Voice } from "@streetthai/content";
import {
  layOutSteps,
  stepSize,
  type LineSyllable,
  type StepLayout,
  type StepRoom,
} from "@streetthai/ui";
import { expect, test } from "vitest";
import { followWords } from "../src/features/build-up/step-words.ts";
import { buildUpCatalog } from "./build-up-library.ts";

const ids = buildUpCatalog.topics.flatMap(({ scenes }) =>
  scenes.flatMap(({ buildUps }) => buildUps.map(({ id }) => id)),
);
const large: Phone = { width: 342, largest: 128, meaningHeight: 20, meaningGap: 9, free: 540 };
const small: Phone = { ...large, width: 312, largest: 104, free: 440 };

test("the sizes of the frames, with “or not?” under mái", async () => {
  expect(await sizes("can", "male", large)).toEqual([
    "128",
    "77",
    "51",
    "47 sà-gɛɛn jàai / dâai mái kráp",
  ]);
  expect(await sizes("can", "male", small)).toEqual([
    "104",
    "70",
    "46",
    "43 sà-gɛɛn jàai / dâai mái kráp",
  ]);
});

test("the lengths of a step are those of the frames", () => {
  expect(stepSize(77)).toMatchObject({ ring: 42, ringLine: 7 });
  expect(stepSize(77).strokesTop).toBeCloseTo(112.2, 1);
  expect(stepSize(77).rowHeight).toBeCloseTo(233, 0);
  expect(stepSize(47).ring).toBeCloseTo(32.9);
  expect(stepSize(47).ringLine).toBe(5);
});

test("every step of every Build-up fits, and no word grows from one step to the next", async () => {
  const seen: Record<string, readonly string[]> = {};
  for (const phone of [large, small]) {
    for (const voice of ["male", "female"] as const satisfies readonly Voice[]) {
      for (const id of ids) {
        const layouts = await layOut(id, voice, phone);
        const words = layouts.map(({ word }) => word);
        expect(words).toEqual(words.toSorted((one, other) => other - one));
        for (const { height, rows, word } of layouts) {
          expect(height).toBeLessThanOrEqual(phone.free);
          expect(word).toBeGreaterThanOrEqual(rows === 1 ? 40 : 30);
        }
        seen[`${id} ${voice} ${phone.width}`] = await sizes(id, voice, phone);
      }
    }
  }
  expect(seen).toMatchInlineSnapshot(`
    {
      "can female 312": [
        "104",
        "70",
        "46",
        "46 sà-gɛɛn jàai / dâai mái ká",
      ],
      "can female 342": [
        "128",
        "77",
        "51",
        "51 sà-gɛɛn jàai / dâai mái ká",
      ],
      "can male 312": [
        "104",
        "70",
        "46",
        "43 sà-gɛɛn jàai / dâai mái kráp",
      ],
      "can male 342": [
        "128",
        "77",
        "51",
        "47 sà-gɛɛn jàai / dâai mái kráp",
      ],
      "do female 312": [
        "104",
        "67",
        "65 tam à-rai / yùu ká",
      ],
      "do female 342": [
        "128",
        "74",
        "74 tam à-rai / yùu ká",
      ],
      "do male 312": [
        "104",
        "67",
        "65 tam à-rai / yùu kráp",
      ],
      "do male 342": [
        "128",
        "74",
        "74 tam à-rai / yùu kráp",
      ],
      "eat female 312": [
        "104",
        "70",
        "58 gin kâao / lɛ́ɛo kâ",
        "44 gin kâao lɛ́ɛo / rʉ̌ʉ yang ká",
      ],
      "eat female 342": [
        "128",
        "76",
        "75 gin kâao / lɛ́ɛo kâ",
        "49 gin kâao lɛ́ɛo / rʉ̌ʉ yang ká",
      ],
      "eat male 312": [
        "104",
        "70",
        "65 gin kâao / lɛ́ɛo kráp",
        "41 gin kâao lɛ́ɛo / rʉ̌ʉ yang kráp",
      ],
      "eat male 342": [
        "128",
        "76",
        "72 gin kâao / lɛ́ɛo kráp",
        "45 gin kâao lɛ́ɛo / rʉ̌ʉ yang kráp",
      ],
      "go female 312": [
        "104",
        "61",
        "61 bpai dəən / lên kâ",
      ],
      "go female 342": [
        "128",
        "67",
        "67 bpai dəən / lên kâ",
      ],
      "go male 312": [
        "104",
        "61",
        "61 bpai dəən / lên kráp",
      ],
      "go male 342": [
        "128",
        "67",
        "67 bpai dəən / lên kráp",
      ],
      "have female 312": [
        "104",
        "43 mii / kriim-gan-dɛ̀ɛt",
        "34 mii kriim-gan-dɛ̀ɛt / mái ká",
      ],
      "have female 342": [
        "128",
        "47 mii / kriim-gan-dɛ̀ɛt",
        "37 mii kriim-gan-dɛ̀ɛt / mái ká",
      ],
      "have male 312": [
        "104",
        "43 mii / kriim-gan-dɛ̀ɛt",
        "34 mii kriim-gan-dɛ̀ɛt / mái kráp",
      ],
      "have male 342": [
        "128",
        "47 mii / kriim-gan-dɛ̀ɛt",
        "37 mii kriim-gan-dɛ̀ɛt / mái kráp",
      ],
      "like female 312": [
        "104",
        "57 chɔ̂ɔp / má-mûang",
        "35 chɔ̂ɔp má-mûang / tîi-sùt kâ",
      ],
      "like female 342": [
        "118",
        "63 chɔ̂ɔp / má-mûang",
        "39 chɔ̂ɔp má-mûang / tîi-sùt kâ",
      ],
      "like male 312": [
        "104",
        "57 chɔ̂ɔp / má-mûang",
        "35 chɔ̂ɔp má-mûang / tîi-sùt kráp",
      ],
      "like male 342": [
        "118",
        "63 chɔ̂ɔp / má-mûang",
        "39 chɔ̂ɔp má-mûang / tîi-sùt kráp",
      ],
      "speak female 312": [
        "104",
        "75",
        "46",
        "46 pûut tai dâai / nít-nɔ̀i kâ",
      ],
      "speak female 342": [
        "128",
        "83",
        "51",
        "51 pûut tai dâai / nít-nɔ̀i kâ",
      ],
      "speak male 312": [
        "104",
        "75",
        "46",
        "46 pûut tai dâai / nít-nɔ̀i kráp",
      ],
      "speak male 342": [
        "128",
        "83",
        "51",
        "51 pûut tai dâai / nít-nɔ̀i kráp",
      ],
      "want female 312": [
        "104",
        "57",
        "57 yàak lɔɔng / an níi kâ",
      ],
      "want female 342": [
        "128",
        "63",
        "63 yàak lɔɔng / an níi kâ",
      ],
      "want male 312": [
        "104",
        "57",
        "55 yàak lɔɔng / an níi kráp",
      ],
      "want male 342": [
        "128",
        "63",
        "60 yàak lɔɔng / an níi kráp",
      ],
    }
  `);
});

test("rows break only between words, and where the content says", () => {
  const line = {
    syllables: [syllable("long", true), syllable("word"), syllable("two"), syllable("three")],
    meanings: [],
    room: 600,
  };
  const breaks = (firstRow?: number) =>
    layOutSteps([{ ...line, firstRow }], { ...large, width: 250 })[0]?.words.map(({ row }) => row);
  expect(breaks()).toEqual([0, 1, 1]);
  expect(breaks(3)).toEqual([0, 0, 1]);
});

test("a low room makes the words smaller, down to 24, and a wide meaning moves the next word on", () => {
  const line = {
    syllables: [
      { soundSpelling: "gin", tone: "mid", joinsNext: false },
      { soundSpelling: "kâao", tone: "falling", joinsNext: false },
    ],
    meanings: [150, 40],
    room: 600,
  } as const;
  const [wide] = layOutSteps([line], large);
  expect(wide?.words[1]?.x).toBeGreaterThanOrEqual(159);
  const [low] = layOutSteps([{ ...line, room: 40 }], large);
  expect(low?.word).toBe(24);
  const lying = layOutSteps(
    [line, line].map((one) => ({ ...one, room: 40 })),
    { ...large, width: 796 },
  );
  expect(lying.map(({ rows }) => rows)).toEqual([1, 1]);
});

interface Phone extends StepRoom {
  readonly free: number;
}

function syllable(soundSpelling: string, joinsNext = false): LineSyllable {
  return { soundSpelling, tone: "mid", joinsNext };
}

async function layOut(id: string, voice: Voice, phone: Phone): Promise<readonly StepLayout[]> {
  const buildUp = await loaded(id);
  const { steps } = followWords(buildUp.steps, voice);
  const lines = steps.map(({ words, hasMeanings }, index) => ({
    syllables: words.flatMap(({ syllables }) => syllables),
    meanings: hasMeanings ? words.map(({ meaning }) => widthOf(meaning)) : [],
    firstRow: index === steps.length - 1 ? buildUp.card.firstRow : undefined,
    room: phone.free,
  }));
  return layOutSteps(lines, phone);
}

/** Each step as its word size and, when it has more than one row, its rows. */
async function sizes(id: string, voice: Voice, phone: Phone): Promise<readonly string[]> {
  const layouts = await layOut(id, voice, phone);
  const { steps } = followWords((await loaded(id)).steps, voice);
  return layouts.map(({ word, rows, words }, index) => {
    if (rows === 1) return `${word}`;
    const said = steps[index]?.words ?? [];
    const lines = Array.from({ length: rows }, (_row, row) =>
      said
        .filter((_word, at) => words[at]?.row === row)
        .map(({ syllables }) => syllables.map(({ soundSpelling }) => soundSpelling).join("-"))
        .join(" "),
    );
    return `${word} ${lines.join(" / ")}`;
  });
}

/** A meaning is about 7 px a letter at 15 px. The fixture still says “question word” for “or not?”. */
function widthOf(meaning: string): number {
  return (meaning === "question word" ? "or not?" : meaning).length * 7;
}

async function loaded(id: string): Promise<LoadedBuildUp> {
  const buildUp = await buildUpCatalog.getBuildUp(id);
  if (buildUp === undefined) throw new Error(`the fixture has no ${id}`);
  return buildUp;
}

test("meanings stand close under short strokes, and where they were under long ones", async () => {
  const gaps = (await layOut("eat", "male", large)).map(({ words }) =>
    words.map(({ size, meaningTop }) => Math.round(size.rowHeight - meaningTop)),
  );
  expect(gaps[2]?.slice(0, 2), "gin kâao has a falling stroke").toEqual([0, 0]);
  expect(gaps[2]?.at(-1), "lɛ́ɛo kráp has only high ones").toBeGreaterThan(30);
});
