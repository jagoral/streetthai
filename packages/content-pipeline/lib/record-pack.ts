import type { StudioPack } from "@streetthai/content";
import type { ClipAttempt, RecordingAdapters } from "./adapters.ts";
import {
  mapDishLines,
  mapPhraseLines,
  mapPriceLines,
  mapWordLines,
  type ChangeLine,
} from "./map-lines.ts";
import type { EarlierReport } from "./parse/item-report.ts";
import type { ApprovedLibrary } from "./recording-gate.ts";
import { packToRecord } from "./retake.ts";
import { voiceLine } from "./voicing.ts";

export interface RecordingRequest {
  readonly library: ApprovedLibrary;
  readonly topicId: string;
  readonly maxAttempts: number;
  /** Reports of earlier runs that are not published yet; their good clips are used again. */
  readonly earlierReports?: readonly EarlierReport[];
  /** Records only these items, for a sample to listen to. Such a draft cannot be published. */
  readonly only?: readonly string[];
  /** Records exactly these published clips again, by clip name, and nothing else. */
  readonly retakes?: readonly string[];
}

/** What it took to record one item. `failure` is null when every clip passed. */
export interface ItemReport {
  readonly id: string;
  readonly failure: string | null;
  readonly takes: Readonly<Record<string, readonly ClipAttempt[]>>;
}

export interface RecordedPack {
  readonly pack: StudioPack;
  readonly reports: readonly ItemReport[];
}

/**
 * Gives every approved line of a Topic its Preview Audio, using a published clip again where the same
 * voice says the same Thai, and stages the result as a draft. A clip that fails is made again, up to
 * `maxAttempts` times. The recorded pack holds only items with every clip, in the order of the text,
 * and one failing item never loses the others.
 */
export async function recordPack(
  { library, topicId, maxAttempts, earlierReports = [], only, retakes = [] }: RecordingRequest,
  adapters: RecordingAdapters,
): Promise<RecordedPack> {
  const pack = onlyItems(await packToRecord(library, topicId, retakes), only);
  const reports: ItemReport[] = [];

  async function record<Item>(
    id: string,
    item: Item,
    mapLines: (item: Item, change: ChangeLine) => Promise<Item>,
    isWord = false,
  ): Promise<Item | undefined> {
    const takes: Record<string, readonly ClipAttempt[]> = {};
    const earlierTakes = earlierReports.find((report) => report.id === id)?.takes ?? {};
    let recorded: Item | undefined;
    let failure: string | null = null;
    try {
      recorded = await mapLines(item, (line, place) =>
        voiceLine(line, place, { adapters, maxAttempts, takes, earlierTakes, retakes, isWord }),
      );
    } catch (error) {
      failure = error instanceof Error ? error.message : String(error);
    }
    const report = { id, failure, takes };
    reports.push(report);
    await adapters.save(`reports/${id}.json`, `${JSON.stringify(report, null, 2)}\n`);
    return recorded;
  }

  const [phrases, prices, dishes, words] = await Promise.all([
    Promise.all(pack.phrases.map((card) => record(card.id, card, mapPhraseLines))),
    Promise.all(pack.prices.map((item) => record(item.id, item, mapPriceLines))),
    Promise.all(pack.dishes.map((dish) => record(dish.slug, dish, mapDishLines))),
    Promise.all(pack.words.map((word) => record(word.id, word, mapWordLines, true))),
  ]);
  const recorded: StudioPack = {
    ...pack,
    automatedChecksPassed: reports.every(({ failure }) => failure === null),
    phrases: phrases.filter((item) => item !== undefined),
    prices: prices.filter((item) => item !== undefined),
    dishes: dishes.filter((item) => item !== undefined),
    words: words.filter((item) => item !== undefined),
  };
  await adapters.save("pack.json", `${JSON.stringify(recorded, null, 2)}\n`);
  return { pack: recorded, reports };
}

function onlyItems(pack: StudioPack, only: readonly string[] | undefined): StudioPack {
  if (only === undefined) return pack;
  return {
    ...pack,
    phrases: pack.phrases.filter(({ id }) => only.includes(id)),
    prices: pack.prices.filter(({ id }) => only.includes(id)),
    dishes: pack.dishes.filter(({ slug }) => only.includes(slug)),
    words: pack.words.filter(({ id }) => only.includes(id)),
  };
}
