import { expect, test } from "vitest";
import { lineFaults, stageFaults, stageWindows, type LineSyllable } from "../index.ts";

const [smallest] = stageWindows;

test("a short line has no fault in any window", () => {
  for (const stage of stageWindows) {
    expect(stageFaults(line("pèt nɔ́ɔi nɔ̀i kráp"), stage)).toEqual([]);
  }
  expect(lineFaults(line("pèt nɔ́ɔi nɔ̀i kráp"))).toEqual([]);
});

test("a line too long for two rows is too small or too wide in the smallest window", () => {
  const long = line(Array.from({ length: 24 }, () => "mʉ̌an").join(" "));
  expect(stageFaults(long, smallest).length).toBeGreaterThan(0);
});

test("a word wider than a phone row is named", () => {
  expect(lineFaults(line("bprà-chaa-sǎm-pan-tâang-mʉ̌an-glûai"))).toEqual([
    '"bprà-chaa-sǎm-pan-tâang-mʉ̌an-glûai" is wider than a phone row',
  ]);
});

test("a letter without a known width is named once", () => {
  expect(lineFaults(line("ñaa ñaa"))).toEqual(['the letter "ñ" has no known width']);
});

function line(spelled: string): readonly LineSyllable[] {
  return spelled.split(" ").flatMap((word) =>
    word.split("-").map((soundSpelling, index, all) => ({
      soundSpelling,
      tone: "mid" as const,
      joinsNext: index < all.length - 1,
    })),
  );
}
