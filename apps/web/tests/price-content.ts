import { parseStudioPack, voices, type PriceItem } from "@streetthai/content";
import thinSlicePack from "../../../src/content/packs/thin-slice.json";
import { fixtureClipUrl } from "./phrase-content.ts";
import { placeholderCatalog } from "./placeholder-catalog.ts";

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

/** The price items of the committed pack, each with a clip in both voices. */
export function packPrices(): readonly PriceItem[] {
  return parseStudioPack(thinSlicePack).prices;
}
