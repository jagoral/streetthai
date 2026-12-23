import type { Dish, PhraseCard, PriceItem, StudioPack, Voice } from "@streetthai/content";
import type { PackBriefs, PhraseBrief } from "./briefs.ts";
import { checkDish, checkPhrase, checkPrice, priceId, type Check } from "./check-item.ts";
import type { ItemKind } from "./parse/generated.ts";
import { dishPrompt, phrasePrompt, pricePrompt, repliesPrompt } from "./prompts.ts";
import { voiceLines, type Voicing } from "./voicing.ts";

export interface Generation {
  readonly text: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
}

/** Writes one item. `problems` holds what failed in the previous attempt, if any. */
export type WriteItem = (
  kind: ItemKind,
  prompt: string,
  problems: readonly string[],
) => Promise<Generation>;

export interface Speech {
  readonly mp3: Uint8Array;
  readonly credits: number | null;
}

/** Speaks one whole sentence. A new `seed` asks for a new take. */
export type Speak = (thai: string, voice: Voice, seed: number) => Promise<Speech>;

export interface MasteredClip {
  readonly mp3: Uint8Array;
  readonly lufs: number;
  readonly durationMs: number;
}

/** Trims silence, sets loudness and tags a clip as AI voice. */
export type Master = (mp3: Uint8Array) => Promise<MasteredClip>;

export type Transcribe = (mp3: Uint8Array) => Promise<string>;

/** Saves one draft file; paths are relative to the pack's draft folder. */
export type SaveDraft = (path: string, content: string | Uint8Array) => Promise<void>;

export interface PipelineAdapters {
  readonly write: WriteItem;
  readonly speak: Speak;
  readonly master: Master;
  readonly transcribe: Transcribe;
  readonly save: SaveDraft;
}

export interface PipelineRequest {
  readonly packId: string;
  readonly briefs: PackBriefs;
  readonly maxAttempts: number;
  /** An earlier draft whose items are kept as they are, so only missing items are made. */
  readonly keep?: StudioPack | undefined;
}

export interface TextAttempt extends Generation {
  readonly problems: readonly string[];
}

export interface ClipAttempt {
  readonly seed: number;
  readonly thai: string;
  readonly transcript: string;
  readonly lufs: number;
  readonly durationMs: number;
  readonly credits: number | null;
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
  const maker = createMaker(adapters, request.maxAttempts);
  const [phrases, prices, dishes] = await Promise.all([
    Promise.all(
      briefs.phrases.map((brief) => {
        const kept = keep?.phrases.find((card) => card.id === brief.id);
        if (kept !== undefined && kept.replyVariants.length > 0) return kept;
        return maker.make(
          brief.id,
          "phrase",
          kept === undefined ? phrasePrompt(brief) : repliesPrompt(brief, kept.lines.male.thai),
          (text) => checkCard(brief, text, kept),
          voicePhrase,
        );
      }),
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

function checkCard(brief: PhraseBrief, text: string, kept?: PhraseCard): Check<PhraseCard> {
  const check = checkPhrase(brief, text);
  if (!check.ok || kept === undefined) return check;
  return { ok: true, item: { ...kept, replyVariants: check.item.replyVariants } };
}

function createMaker(adapters: PipelineAdapters, maxAttempts: number) {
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
    try {
      const item = await writeChecked(id, kind, prompt, check, texts);
      made = await voice(item, { adapters, maxAttempts, takes });
    } catch (error) {
      failure = error instanceof Error ? error.message : String(error);
    }
    const report = { id, kind, failure, texts, takes };
    reports.push(report);
    await adapters.save(`reports/${id}.json`, `${JSON.stringify(report, null, 2)}\n`);
    return made;
  }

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
      await adapters.save(`raw/${id}-${texts.length + 1}.json`, generation.text);
      const result = check(generation.text);
      problems = result.ok ? [] : result.problems;
      texts.push({ ...generation, problems });
      if (result.ok) return result.item;
    }
    throw new TextRejectedError(id);
  }

  return { make, reports };
}

/** Thrown when no generation of an item passed the checks after the allowed attempts. */
class TextRejectedError extends Error {
  constructor(id: string) {
    super(`No text for ${id} passed its checks.`);
    this.name = "TextRejectedError";
  }
}

async function voicePhrase(card: PhraseCard, voicing: Voicing): Promise<PhraseCard> {
  const [lines, replyVariants] = await Promise.all([
    voiceLines(card.id, card.lines, voicing),
    Promise.all(
      card.replyVariants.map(async (reply, index) => ({
        ...reply,
        lines: await voiceLines(`${card.id}-reply-${index + 1}`, reply.lines, voicing),
      })),
    ),
  ]);
  return { ...card, lines, replyVariants };
}

async function voicePrice(item: PriceItem, voicing: Voicing): Promise<PriceItem> {
  return { ...item, lines: await voiceLines(item.id, item.lines, voicing) };
}

async function voiceDish(dish: Dish, voicing: Voicing): Promise<Dish> {
  return { ...dish, sentences: await voiceLines(dish.slug, dish.sentences, voicing) };
}
