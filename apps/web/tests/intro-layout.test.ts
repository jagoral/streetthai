import { soundIntroScreens, type SoundIntro } from "@streetthai/content";
import { expect, test } from "vitest";
import {
  layOutDesktopScreens,
  layOutPhoneScreens,
  phoneRows,
} from "../src/features/sounds/intro-layout.ts";
import {
  labelOf,
  plainText,
  soundScreens,
  spokenScreen,
} from "../src/features/sounds/sound-screens.ts";
import { vowelHelp } from "../src/features/sounds/vowel-help.ts";
import { buildUpCatalog } from "./build-up-library.ts";

const intro = (await buildUpCatalog.getSoundIntro()) ?? [];

test("a phone 390 wide and one 360 wide have the sizes of the sheet", () => {
  expect(phoneSizes({ width: 342, height: 558, isLow: false, grid: "wide" })).toEqual([
    70, 70, 47, 44,
  ]);
  expect(phoneSizes({ width: 312, height: 520, isLow: false, grid: "wide" })).toEqual([
    56, 56, 42, 42,
  ]);
});

test("words that do not fit over the player shrink with their gaps, and stop at 40, or 32 in the list", () => {
  const low = phoneSizes({ width: 342, height: 378, isLow: true, grid: "wide" });
  expect(low[2]).toBe(47);
  expect(low[0], "screens 1 and 2 have one size").toBe(low[1]);
  for (const [screen, word] of low.entries()) {
    expect(word, `screen ${screen + 1}`).toBeGreaterThanOrEqual(screen === 3 ? 32 : 40);
    expect(word).toBeLessThanOrEqual(
      phoneSizes({ width: 342, height: 558, isLow: false, grid: "wide" })[screen] ?? 0,
    );
  }
  const least = { width: 342, height: 100, isLow: true, grid: "wide" } as const;
  expect(phoneSizes(least)).toEqual([40, 40, 40, 32]);
  expect(phoneLooks(least).map(({ top, rowGap }) => [top, rowGap])).toEqual([
    [4, 14],
    [4, 14],
    [4, 14],
    [4, 8],
  ]);
});

test("sideways one row of words shares one size and one line of labels, down to 32, and the list to 25", () => {
  const looks = phoneLooks({ width: 796, height: 190, isLow: true, grid: "sideways" });
  expect(looks[0]?.word).toBe(looks[1]?.word);
  for (const { labelGaps } of looks) expect(new Set(labelGaps).size).toBe(1);
  expect(phoneSizes({ width: 520, height: 60, isLow: true, grid: "sideways" })).toEqual([
    32, 32, 32, 25,
  ]);
});

test("a desktop has the sizes of the sheet, narrow and low windows smaller ones", () => {
  expect(desktopSizes({ width: 1040, height: 450, isLow: false, scale: 1 })).toEqual([
    122, 122, 76, 88,
  ]);
  expect(desktopSizes({ width: 928, height: 450, isLow: false, scale: 1 })).toEqual([
    109, 109, 68, 79,
  ]);
  expect(desktopSizes({ width: 1040, height: 450, isLow: true, scale: 1 })).toEqual([
    98, 98, 61, 70,
  ]);
});

test("on a low desktop window the words shrink until the player fits, and both pairs stay equal", () => {
  const sizes = [450, 380, 340, 300, 250].map((height) =>
    desktopSizes({ width: 1040, height, isLow: false, scale: 1 }),
  );
  expect(sizes.map(([first, second]) => first === second)).toEqual([true, true, true, true, true]);
  expect(sizes.map(([first]) => first)).toEqual(
    sizes.map(([first]) => first).toSorted((one, other) => (other ?? 0) - (one ?? 0)),
  );
  expect(sizes[4]?.[0]).toBeLessThan(80);
});

test("each letter that the last screen names has its help beside a word that is written with it", () => {
  const words = intro.at(-1) ?? [];
  const letters = words.map(({ id }) => labelOf(3, id)?.vowel);
  expect(letters).toEqual(Object.keys(vowelHelp));
  for (const [index, letter] of letters.entries()) {
    expect(plainText(soundScreens[3]?.text ?? [])).toContain(letter);
    const spelled = words[index]?.lines.male.syllables.map(({ soundSpelling }) => soundSpelling);
    expect(spelled?.join("")).toContain(letter);
  }
});

test("every word of the pack has its label, and every screen its rows", () => {
  expect(soundScreens).toHaveLength(soundIntroScreens.length);
  for (const [screen, words] of soundIntroScreens.entries()) {
    for (const rows of [phoneRows.wide, phoneRows.narrow]) {
      expect(rows[screen]?.reduce((sum, count) => sum + count, 0)).toBe(words.length);
    }
    for (const id of words) expect(labelOf(screen, id), `${id} has a label`).toBeDefined();
  }
  expect(plainText(labelOf(2, "intro-shoulder")?.parts ?? [])).toBe("bed");
  expect(spokenScreen(1)).toBe(
    "Short and long vowels. Screen 2 of 4. A vowel written twice is long.",
  );
});

type Room = Parameters<typeof layOutPhoneScreens>[1];

function phoneLooks(room: Room) {
  return layOutPhoneScreens(intro.map(syllablesOf), room);
}

function phoneSizes(room: Room): readonly number[] {
  return phoneLooks(room).map(({ word }) => word);
}

function desktopSizes(room: Parameters<typeof layOutDesktopScreens>[1]): readonly number[] {
  return layOutDesktopScreens(intro.map(syllablesOf), room).map(({ word }) => word);
}

function syllablesOf(words: SoundIntro[number]) {
  return words.map(({ lines }) => lines.male.syllables);
}
