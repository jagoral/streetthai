import { createContentCatalog, libraryFrom, type GoodToKnow } from "@streetthai/content";
import { topicOf } from "./topic-library.ts";

export const note: GoodToKnow = {
  title: "Prices in the market",
  text: "Many stalls show the price on a small sign. Where there is no sign, people simply ask, and the seller often shows the number on a calculator or a phone. At 7-Eleven in grung-têep each price is on the shelf.",
  confirmedBy: "ai",
};

/** A free Topic in which the first phrase has a note, the second none, and the third a note but no replies. */
export const notedCatalog = createContentCatalog(
  "internal",
  libraryFrom([
    topicOf({
      id: "greetings",
      access: "free",
      scenes: { meet: ["how-much", "takeaway", "delicious"] },
      goodToKnow: { "how-much": note, delicious: note },
    }),
  ]),
);
