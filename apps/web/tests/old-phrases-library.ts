import {
  createContentCatalog,
  currentPhraseId,
  libraryFrom,
  parseStudioPack,
} from "@streetthai/content";
import { metDaysKey } from "../src/features/old-lines/met-days.ts";
import { placesKey } from "../src/features/topics/places.ts";
import { frozenPack } from "./frozen-pack.ts";
import { topicOf } from "./topic-library.ts";

const packs = [
  topicOf({
    id: "first-days",
    access: "free",
    scenes: {
      breakfast: ["not-spicy", "no-chili", "bottle-of-water", "delicious", "check-bill"],
      snack: ["how-much", "takeaway", "less-sweet", "pay-by-scan", "pay-cash"],
      way: ["learning-thai", "dont-understand", "speak-slowly", "where-toilet"],
    },
  }),
  topicOf({
    id: "getting-around",
    access: "free",
    scenes: { taxi: ["use-meter", "turn-left-here", "stop-here"] },
  }),
];

/**
 * Two free Topics that never change, for the phrases that come back on a later day. The first has Scenes of
 * five, five and four phrases.
 */
export const oldPhrasesCatalog = createContentCatalog("internal", libraryFrom(packs));

/** The same, but the first phrase has the id of the call for help, which has a warning. */
export const warningCatalog = createContentCatalog(
  "internal",
  libraryFrom(
    packs.map((pack) =>
      parseStudioPack(JSON.parse(JSON.stringify(pack).replaceAll('"not-spicy"', '"help-me"'))),
    ),
  ),
);

/** The same, but the Scene that ends the second day has a name as long as the longest one of the course. */
export const longNameCatalog = createContentCatalog(
  "internal",
  libraryFrom(
    packs.map((pack) =>
      parseStudioPack(
        JSON.parse(JSON.stringify(pack).replaceAll("The Scene snack", "When something goes wrong")),
      ),
    ),
  ),
);

/** The ids of the first Topic, in the order of the course. */
export const course =
  oldPhrasesCatalog.topics[0]?.scenes.flatMap(({ phrases }) => phrases.map(({ id }) => id)) ?? [];

const manyIds = frozenPack.phrases
  .map(({ id }) => id)
  .filter((id) => currentPhraseId(id) === id)
  .slice(0, 22);
const [manyOld, ofToday] = [manyIds.slice(0, 18), manyIds.slice(18, 21)];

/** A free Topic with a Scene of 18 phrases, as many as come back on one day, and one of three for today. */
export const longDayCatalog = createContentCatalog(
  "internal",
  libraryFrom([
    topicOf({
      id: "first-days",
      access: "free",
      scenes: { before: manyOld, today: ofToday, later: manyIds.slice(21) },
    }),
  ]),
);

/** The storage of a phone on which only the 14 old phrases after the Scene of the day are left. */
export function secondPartOfALongDay(yesterday: string, today: string): Map<string, string> {
  const met = [...manyOld, ...ofToday];
  const lines = met.map((id) => [id, { days: 1, last: manyOld.includes(id) ? yesterday : today }]);
  const offer = {
    day: today,
    lines: manyOld,
    passed: manyOld.slice(0, 4),
    until: ofToday.at(-1),
  };
  return new Map([
    [placesKey, JSON.stringify({ opened: met, recent: met.toReversed() })],
    [metDaysKey, JSON.stringify({ last: today, before: yesterday, lines, offer })],
  ]);
}
