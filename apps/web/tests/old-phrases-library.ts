import { createContentCatalog, libraryFrom, parseStudioPack } from "@streetthai/content";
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
