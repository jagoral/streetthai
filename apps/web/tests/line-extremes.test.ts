import type { Syllable } from "@streetthai/content";
import type { Tone } from "@streetthai/ui";
import { expect, test } from "vitest";
import { lineExtremes, type NamedLine } from "./line-extremes.ts";

test("the extremes are the longest line, the widest word and the closest meeting of each two tones", () => {
  const lines = [
    line("longest", "maa maa maa maa maa maa"),
    line("widest word", "maa-maa-maa maa"),
    line("wide pair", "mâak nʉ̀ng"),
    line("close pair", "mâi mài"),
    line("ordinary", "maa maak"),
  ];
  expect(lineExtremes(lines).map(({ name }) => name)).toEqual([
    "longest",
    "widest word",
    "close pair",
  ]);
});

function line(name: string, spelled: string): NamedLine {
  const syllables = spelled.split(" ").flatMap((word) =>
    word.split("-").map((soundSpelling, index, all) => ({
      soundSpelling,
      tone: toneOf(soundSpelling),
      joinsNext: index < all.length - 1,
    })),
  ) satisfies Syllable[];
  return { name, syllables };
}

function toneOf(soundSpelling: string): Tone {
  const mark = soundSpelling.normalize("NFD").match(/\p{M}/u)?.[0];
  return mark === undefined ? "mid" : mark === "\u0300" ? "low" : "falling";
}
