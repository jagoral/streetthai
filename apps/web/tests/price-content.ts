import { voices, type PriceItem } from "@streetthai/content";
import { questionsInTurns } from "../src/features/price-drill/price-questions.ts";
import { frozenPack } from "./frozen-pack.ts";
import { fixtureClipUrl } from "./phrase-content.ts";
import { placeholderCatalog } from "./placeholder-catalog.ts";
import { unmixed } from "./random-from.ts";

const seededPrices = await placeholderCatalog.listPrices();

/** The placeholder fixture price items. */
export function seedPrices(): readonly PriceItem[] {
  return seededPrices;
}

/**
 * The seeded price items with the fixture clip on each listed line, or on every line when no ids
 * are given.
 */
export function pricesWithClips(ids?: readonly string[]): PriceItem[] {
  return seedPrices().map((item) => {
    if (ids !== undefined && !ids.includes(item.id)) return item;
    const lines: PriceItem["lines"] = {};
    for (const voice of voices) {
      const line = item.lines[voice];
      if (line !== undefined)
        lines[voice] = { ...line, clip: { url: fixtureClipUrl, source: "preview" } };
    }
    return { ...item, lines };
  });
}

/** The price items of the frozen pack, each with a clip in both voices. */
export function packPrices(): readonly PriceItem[] {
  return frozenPack.prices;
}

/** The same items as a run asks them when nothing mixes them, and at the end the ones that it leaves out. */
export function packPricesAsAsked(): readonly PriceItem[] {
  const items = packPrices();
  const asked = questionsInTurns(items, "male", unmixed).map(({ id }) => id);
  const placeOf = ({ id }: PriceItem) => (asked.includes(id) ? asked.indexOf(id) : asked.length);
  return items.toSorted((one, other) => placeOf(one) - placeOf(other));
}
