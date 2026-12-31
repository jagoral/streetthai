import { parseStudioPack, type StudioPack } from "@streetthai/content";
import { describe, expect, test } from "vitest";
import {
  liveDoubts,
  nativePage,
  nativeVerdicts,
  recordSpotCheck,
  refreshedPacks,
  replyHash,
  SpotCheckRefusedError,
  type Library,
} from "../index.ts";
import { textPack } from "./builders.ts";
import { day, decided, libraryOf, listed, read, reviewed } from "./library-builders.ts";

const passed = { passed: true, reviewer: "AB", date: day };
const stop = { soundSpelling: "jɔ̀ɔt", tone: "low", joinsNext: false } as const;
const bare = reviewed(libraryOf(withSpokenReplies(parseStudioPack(textPack()))));
const explained = withMeanings(bare, "stop");

describe("the Word Meanings of replies in a live build", () => {
  test("keep a pack closed until the native speaker has read them", () => {
    const readBefore = decided(read(listed(bare)));
    expect(liveDoubts(packOf(readBefore), readBefore)).toEqual([]);

    const added = refreshed(withMeanings(readBefore, "stop"));
    const unread = [expect.stringMatching(/stop-here has Word Meanings .* has not read/)];
    expect(liveDoubts(packOf(added), added)).toEqual(unread);
    expect(() => recordSpotCheck(packOf(added), added, passed)).toThrow(SpotCheckRefusedError);

    const readAfter = read(added);
    expect(liveDoubts(packOf(readAfter), readAfter)).toEqual([]);
    expect(packOf(heard(readAfter)).spotCheck).toEqual(passed);
  });

  test("close a pack that was open when they come or change after the spot-check", () => {
    const open = heard(decided(read(listed(refreshed(explained)))));
    expect(packOf(open).spotCheck).toEqual(passed);

    const changed = refreshed(withMeanings(open, "park"));
    expect(packOf(changed).spotCheck).toBeNull();
    expect(packOf(refreshed(read(changed))).spotCheck).toEqual(passed);
  });

  test("keep a pack closed when the native speaker refused one, and refuse no line", () => {
    const ready = refreshed(explained);
    const refused = decided(read(listed(ready), { wrongReplies: ["stop-here"] }));
    expect(liveDoubts(packOf(refused), refused)).toEqual([
      expect.stringMatching(/stop-here has Word Meanings .* refused/),
    ]);
    expect(idsOnPage(refused)).toEqual([]);

    const corrected = refreshed(withMeanings(refused, "park"));
    expect(idsOnPage(corrected)).toEqual(["stop-here"]);
    expect(liveDoubts(packOf(corrected), read(corrected))).toEqual([]);
  });
});

describe("the native speaker's page", () => {
  test("shows the Word Meanings of replies, also of an item that is not on the list", () => {
    const library = { ...explained, nativeList: { seed: 1, required: {} } };
    const entries = nativePage(library).topics.flatMap(({ items }) => items);
    expect(entries.map(({ id }) => id)).toEqual(["stop-here"]);
    expect(
      entries[0]?.replies.flatMap(({ lines }) => lines.flatMap(({ wordMeanings }) => wordMeanings)),
    ).toContain("stop");
    expect(idsOnPage({ ...bare, nativeList: library.nativeList })).toEqual([]);
  });

  test("does not ask again about a card whose line the native speaker refused", () => {
    const refused = read(listed(bare), { refused: ["stop-here"] });
    expect(idsOnPage(withMeanings(refused, "stop"))).toEqual([]);
  });

  test("an answer about other Word Meanings than today's is left out", () => {
    const library = listed(explained);
    const verdicts = nativePage(library)
      .topics.flatMap(({ items }) => items)
      .filter(({ id }) => id === "stop-here")
      .map(({ id, textHash, replyMeaningsHash: hash }) => ({
        id,
        textHash,
        marks: { thai: "ok", soundSpelling: "ok", tip: "ok" },
        replyMeanings: { hash, mark: "ok" },
        clips: [],
        note: null,
      }));
    const file = JSON.stringify({ kind: "native-verdicts", reader: "AB", date: day, verdicts });
    expect(nativeVerdicts(library, file).verdicts).toHaveLength(1);
    const later = nativeVerdicts(withMeanings(library, "park"), file);
    expect(later.verdicts).toMatchObject([{ id: "stop-here", replyMeanings: null }]);
    expect(later.remarks).toEqual([expect.stringMatching(/stop-here has other Word Meanings/)]);
  });
});

/** The library with `meaning` as the one Word Meaning of every reply. */
function withMeanings(library: Library, meaning: string): Library {
  const replyMeanings = Object.fromEntries(
    library.published
      .flatMap(({ phrases }) => phrases)
      .flatMap((card) =>
        card.replyVariants.map((reply) => [
          replyHash(reply),
          { thai: reply.lines.male.thai, wordMeanings: [meaning], date: day },
        ]),
      ),
  );
  return { ...library, replyMeanings };
}

/** The pack whose replies say one word before the polite one, so that there is a word to explain. */
function withSpokenReplies(pack: StudioPack): StudioPack {
  return {
    ...pack,
    phrases: pack.phrases.map((card) => ({
      ...card,
      replyVariants: card.replyVariants.map((reply) => {
        const { male, female } = reply.lines;
        const lines = {
          male: { ...male, thai: `จอด${male.thai}`, syllables: [stop, ...male.syllables] },
          female: { ...female, thai: `จอด${female.thai}`, syllables: [stop, ...female.syllables] },
        };
        return { ...reply, lines };
      }),
    })),
  };
}

function refreshed(library: Library): Library {
  return { ...library, published: refreshedPacks(library) };
}

function heard(library: Library): Library {
  const spotChecks = { draft: recordSpotCheck(packOf(library), library, passed) };
  return refreshed({ ...library, spotChecks });
}

function packOf({ published: [pack] }: Library): StudioPack {
  if (pack === undefined) throw new TypeError("there is no pack");
  return pack;
}

function idsOnPage(library: Library): readonly string[] {
  return nativePage(library).topics.flatMap(({ items }) => items.map(({ id }) => id));
}
