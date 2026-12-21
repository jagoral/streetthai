import { createContentCatalog, voices, type PriceItem } from "@streetthai/content";
import { fixtureClipUrl } from "./phrase-content.ts";

const seededPrices = await createContentCatalog("internal").listPrices();

/** The committed placeholder price items, as the composition root loads them. */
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
