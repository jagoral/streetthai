import { describe, expect, test } from "vitest";
import {
  buildModes,
  createContentCatalog,
  libraryFrom,
  parseStudioPack,
  soundIntroPack,
  soundIntroScreens,
  type BuildMode,
} from "../index.ts";
import { pack, phraseCard } from "./builders.ts";

const clip = {
  url: "https://audio.streetthai.app/clip.mp3",
  source: "preview",
};
const { male, female } = phraseCard().lines;
const lines = { male: { ...male, clip }, female: { ...female, clip } };
const words: readonly object[] = soundIntroScreens
  .flat()
  .map((id) => ({ id, status: "generated", meaning: id, lines }));
const passed = { passed: true, reviewer: "TFL reviewer", date: "2026-12-01" };

describe("the Sound Spelling intro", () => {
  test("is there with the words of its four screens in their order, however the pack lists them", async () => {
    const catalog = catalogOf({ words: words.toReversed() });
    expect(catalog.hasSoundIntro).toBe(true);
    const screens = await catalog.getSoundIntro();
    expect(screens?.map((screen) => screen.map(({ id }) => id))).toEqual(soundIntroScreens);
  });

  test.each([
    ["one word is missing", words.slice(1)],
    ["one word is a placeholder", words.with(3, { ...words[3], status: "placeholder" })],
    [
      "one word has a clip of one voice only",
      words.with(5, { ...words[5], lines: { ...lines, female } }),
    ],
  ])("is nowhere while %s", async (_reason, some) => {
    const catalog = catalogOf({ words: some });
    expect(catalog.hasSoundIntro).toBe(false);
    expect(await catalog.getSoundIntro()).toBeUndefined();
  });

  test("takes a word from a Word Set, and is nowhere while that set may not be shown", async () => {
    const [walk, others] = [words.slice(-1), words.slice(0, -1)];
    const catalog = catalogOf({ words: others, wordSet: walk });
    expect(catalog.hasSoundIntro).toBe(true);
    const screens = await catalog.getSoundIntro();
    expect(screens?.flat().map(({ id }) => id)).toEqual(soundIntroScreens.flat());
    expect(
      catalogOf({ words: others, wordSet: walk, spotCheck: passed, mode: "live" }).hasSoundIntro,
    ).toBe(false);
  });

  test("reaches Learners only after the native spot-check", () => {
    expect(seenIn({})).not.toContain("live");
    expect(seenIn({ spotCheck: passed })).toContain("live");
  });
});

interface IntroSetup {
  readonly words?: readonly object[];
  /** The words of a second pack, which nobody has spot-checked. */
  readonly wordSet?: readonly object[];
  readonly spotCheck?: object;
  readonly mode?: BuildMode;
}

function catalogOf({
  words: some = words,
  wordSet = [],
  spotCheck,
  mode = "user-testing",
}: IntroSetup) {
  const intro = pack({
    id: soundIntroPack,
    phrases: [],
    prices: [],
    dishes: [],
    words: some,
    ...(spotCheck === undefined ? {} : { spotCheck }),
  });
  const other = pack({
    id: "everyday-actions",
    phrases: [],
    prices: [],
    dishes: [],
    words: wordSet,
  });
  return createContentCatalog(mode, libraryFrom([intro, other].map(parseStudioPack)));
}

/** The builds that show the intro. */
function seenIn(setup: IntroSetup): readonly BuildMode[] {
  return buildModes.filter((mode) => catalogOf({ ...setup, mode }).hasSoundIntro);
}
