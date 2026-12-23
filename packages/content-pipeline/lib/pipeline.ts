import type { Dish, PhraseCard, PriceItem, StudioPack } from "@streetthai/content";
import type { ClipAttempt, Generation, PipelineAdapters } from "./adapters.ts";
import type { PackBriefs } from "./briefs.ts";
import { checkDish, checkPhrase, checkPrice, priceId, type Check } from "./check-item.ts";
import type { EarlierReport } from "./parse/item-report.ts";
import type { ItemKind } from "./parse/generated.ts";
import { dishPrompt, phrasePrompt, pricePrompt } from "./prompts.ts";
import { settleAll } from "./settle.ts";
import { voiceLines, type Voicing } from "./voicing.ts";

export interface PipelineRequest {
  readonly packId: string;
  readonly briefs: PackBriefs;
  readonly maxAttempts: number;
  /** An earlier draft whose items are kept as they are, so only missing items are made. */
  readonly keep?: StudioPack | undefined;
  /** Reports of items that did not finish; their checked text and good clips are used again. */
  readonly earlierReports?: readonly EarlierReport[];
}

export interface TextAttempt extends Generation {
  readonly problems: readonly string[];
}

/** What it took to make one item. `failure` is null when the item passed. */
export interface ItemReport {
  readonly id: string;
  readonly kind: ItemKind;
  readonly failure: string | null;
  readonly texts: readonly TextAttempt[];
  readonly takes: Readonly<Record<string, readonly ClipAttempt[]>>;
}

export interface PipelineResult {
  readonly pack: StudioPack;
  /** One report per item made in this run; kept items have none. */
  readonly reports: readonly ItemReport[];
}

/**
 * Takes briefs through generation, the automated checks and Preview Audio, and stages everything as
 * drafts. An item or clip that fails is made again, up to `maxAttempts` times, and never patched.
 * The pack holds only items that passed with every clip, in brief order, and one failing item never
 * loses the others.
 */
export async function runPipeline(
  request: PipelineRequest,
  adapters: PipelineAdapters,
): Promise<PipelineResult> {
  const { briefs, keep } = request;
  const maker = createMaker(adapters, request.maxAttempts, request.earlierReports ?? []);
  const [phrases, prices, dishes] = await Promise.all([
    Promise.all(
      briefs.phrases.map(
        (brief) =>
          keep?.phrases.find((card) => card.id === brief.id) ??
          maker.make(
            brief.id,
            "phrase",
            phrasePrompt(brief),
            (text) => checkPhrase(brief, text),
            voicePhrase,
          ),
      ),
    ),
    Promise.all(
      briefs.prices.map(
        (brief) =>
          keep?.prices.find((item) => item.id === priceId(brief)) ??
          maker.make(
            priceId(brief),
            "price",
            pricePrompt(brief),
            (text) => checkPrice(brief, text),
            voicePrice,
          ),
      ),
    ),
    Promise.all(
      briefs.dishes.map(
        (brief) =>
          keep?.dishes.find((dish) => dish.slug === brief.slug) ??
          maker.make(
            brief.slug,
            "dish",
            dishPrompt(brief),
            (text) => checkDish(brief, text),
            voiceDish,
          ),
      ),
    ),
  ]);
  const pack: StudioPack = {
    id: request.packId,
    automatedChecksPassed: ![...phrases, ...prices, ...dishes].includes(undefined),
    spotCheck: null,
    phrases: phrases.filter((item) => item !== undefined),
    prices: prices.filter((item) => item !== undefined),
    dishes: dishes.filter((item) => item !== undefined),
  };
  await adapters.save("pack.json", `${JSON.stringify(pack, null, 2)}\n`);
  return { pack, reports: maker.reports };
}

function createMaker(
  adapters: PipelineAdapters,
  maxAttempts: number,
  earlierReports: readonly EarlierReport[],
) {
  const reports: ItemReport[] = [];

  async function make<Item>(
    id: string,
    kind: ItemKind,
    prompt: string,
    check: (text: string) => Check<Item>,
    voice: (item: Item, voicing: Voicing) => Promise<Item>,
  ): Promise<Item | undefined> {
    const texts: TextAttempt[] = [];
    const takes: Record<string, readonly ClipAttempt[]> = {};
    let made: Item | undefined;
    let failure: string | null = null;
    const earlier = earlierReports.find((report) => report.id === id);
    try {
      const item =
        checkedBefore(earlier, check, texts) ??
        (await writeChecked(id, kind, prompt, check, texts));
      made = await voice(item, {
        adapters,
        maxAttempts,
        takes,
        earlierTakes: earlier?.takes ?? {},
      });
    } catch (error) {
      failure = error instanceof Error ? error.message : String(error);
    }
    const report = { id, kind, failure, texts, takes };
    reports.push(report);
    await Promise.all(
      texts.map(({ text }, index) => adapters.save(`raw/${id}-${index + 1}.json`, text)),
    );
    await adapters.save(`reports/${id}.json`, `${JSON.stringify(report, null, 2)}\n`);
    return made;
  }

  /** Saves nothing between attempts: items that fail together must ask again together, as a batch. */
  async function writeChecked<Item>(
    id: string,
    kind: ItemKind,
    prompt: string,
    check: (text: string) => Check<Item>,
    texts: TextAttempt[],
  ): Promise<Item> {
    let problems: readonly string[] = [];
    while (texts.length < maxAttempts) {
      const generation = await adapters.write(kind, prompt, problems);
      const result = check(generation.text);
      problems = result.ok ? [] : result.problems;
      texts.push({ ...generation, problems });
      if (result.ok) return result.item;
    }
    throw new TextRejectedError(id);
  }

  return { make, reports };
}

/** The item an earlier run already wrote and checked, if its text still passes today's checks. */
function checkedBefore<Item>(
  earlier: EarlierReport | undefined,
  check: (text: string) => Check<Item>,
  texts: TextAttempt[],
): Item | undefined {
  const last = earlier?.texts.at(-1);
  if (last === undefined || last.problems.length > 0) return undefined;
  const result = check(last.text);
  if (!result.ok) return undefined;
  texts.push({ text: last.text, inputTokens: 0, outputTokens: 0, problems: [] });
  return result.item;
}

/** Thrown when no generation of an item passed the checks after the allowed attempts. */
class TextRejectedError extends Error {
  constructor(id: string) {
    super(`No text for ${id} passed its checks.`);
    this.name = "TextRejectedError";
  }
}

async function voicePhrase(card: PhraseCard, voicing: Voicing): Promise<PhraseCard> {
  const replies = settleAll(
    card.replyVariants.map(async (reply, index) => ({
      ...reply,
      lines: await voiceLines(`${card.id}-reply-${index + 1}`, reply.lines, voicing),
    })),
  );
  const [lines] = await Promise.allSettled([voiceLines(card.id, card.lines, voicing), replies]);
  if (lines.status === "rejected") throw lines.reason;
  return { ...card, lines: lines.value, replyVariants: await replies };
}

async function voicePrice(item: PriceItem, voicing: Voicing): Promise<PriceItem> {
  return { ...item, lines: await voiceLines(item.id, item.lines, voicing) };
}

async function voiceDish(dish: Dish, voicing: Voicing): Promise<Dish> {
  return { ...dish, sentences: await voiceLines(dish.slug, dish.sentences, voicing) };
}
