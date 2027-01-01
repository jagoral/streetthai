import type { StudioPack } from "@streetthai/content";
import { mapPackLines, type NamedLine } from "./map-lines.ts";
import type { EarlierReport } from "./parse/item-report.ts";
import type { Spending } from "./parse/spending.ts";
import { hasGoodTake } from "./voicing.ts";

/** What the owner allows the library to cost in ElevenLabs credits, all Topics and runs together. */
export const creditLimit = 67_500;

/** Thrown before a call or a Topic that could pass `creditLimit`. Nothing is sent. */
export class CreditLimitError extends Error {
  constructor(what: string, wanted: number, spent: number) {
    super(
      `${what} can cost ${wanted} credits, and ${spent} of the ${creditLimit} are spent. Only the owner raises the limit.`,
    );
    this.name = "CreditLimitError";
  }
}

/** What a call is booked for before it is sent. */
export interface Price {
  /** What is spoken, or 0 for a call that only listens. */
  readonly characters: number;
  /** The most we expect it to cost. */
  readonly credits: number;
}

/** A call that costs credits. `credits` is null when the vendor does not say what it cost. */
export type PaidCall<Value> = () => Promise<{
  readonly value: Value;
  readonly credits: number | null;
}>;

/**
 * Counts what every ElevenLabs call costs and stops at the limit. Every call books what we expect it to
 * cost at most and settles it afterwards, so calls at the same time see each other. Only a vendor that
 * charges more than the booking can pass the limit, and then by those few calls. A call that failed
 * without an answer keeps its booking, because the vendor may have charged it. The count names such bookings as `reserved`.
 */
export class CreditMeter {
  readonly #before: Spending;
  readonly #run: string;
  readonly #save: (spending: Spending) => Promise<void>;
  #characters = 0;
  #credits = 0;
  #reserved = 0;
  #saved: Promise<void> = Promise.resolve();

  /** `spent` is every earlier run. `run` names this one, and `save` keeps the count after each change. */
  constructor(spent: Spending, run: string, save: (spending: Spending) => Promise<void>) {
    this.#before = spent;
    this.#run = run;
    this.#save = save;
  }

  /** The credits of all runs, this one included. */
  get spent(): number {
    return creditsOf(this.#before) + this.#credits;
  }

  /** Throws `CreditLimitError` when `wanted` more credits could pass the limit. */
  check(what: string, wanted: number): void {
    if (this.spent + wanted > creditLimit) throw new CreditLimitError(what, wanted, this.spent);
  }

  /** Makes a call when its price still fits. */
  async pay<Value>(what: string, price: Price, call: PaidCall<Value>): Promise<Value> {
    const { characters, credits: booked } = price;
    this.check(what, booked);
    this.#credits += booked;
    this.#reserved += booked;
    await this.#keep();
    const { value, credits } = await call();
    this.#credits += (credits ?? booked) - booked;
    this.#reserved -= booked;
    if (credits !== 0) this.#characters += characters;
    await this.#keep();
    return value;
  }

  #keep(): Promise<void> {
    const count = {
      characters: this.#characters,
      credits: this.#credits,
      ...(this.#reserved > 0 && { reserved: this.#reserved }),
    };
    const spending = { ...this.#before, [this.#run]: count };
    this.#saved = this.#saved.then(() => this.#save(spending));
    return this.#saved;
  }
}

/**
 * What the clips that `pack` still lacks will cost. What a character cost so far holds its share of the
 * transcripts and alignments, so those count apart only before the first run and for a clip that is only
 * timed again. A clip that `earlierReports` already has costs a timing at most.
 */
export async function estimatedCredits(
  pack: StudioPack,
  spent: Spending,
  earlierReports: readonly EarlierReport[] = [],
): Promise<number> {
  const isMissing = clipsToSpeak(earlierReports);
  const spoken: string[] = [];
  let timings = 0;
  await mapPackLines(pack, async (line, { name, rides }) => {
    if (isMissing({ name, line })) spoken.push(line.thai);
    else if (line.clip === undefined || (rides && line.clip.timing === undefined)) timings += 1;
    return line;
  });
  return Math.ceil(speechCredits(spoken, spent)) + timings;
}

/** Tells the lines that somebody has to speak: those without a clip, in the pack or from an earlier run. */
export function clipsToSpeak(
  earlierReports: readonly EarlierReport[],
): (named: Pick<NamedLine, "name" | "line">) => boolean {
  const drafted = new Map(earlierReports.flatMap(({ takes }) => Object.entries(takes)));
  return ({ name, line }) =>
    line.clip === undefined && !hasGoodTake(drafted.get(name) ?? [], line.thai);
}

/** What speaking these lines will cost, transcripts and alignments included. */
export function speechCredits(lines: readonly string[], spent: Spending): number {
  const characters = lines.reduce((total, thai) => total + speechPrice(thai).characters, 0);
  const said = Object.values(spent).reduce((total, run) => total + run.characters, 0);
  return said === 0 ? characters + 2 * lines.length : (characters * creditsOf(spent)) / said;
}

export function creditsOf(spending: Spending): number {
  return Object.values(spending).reduce((total, { credits }) => total + credits, 0);
}

/** The tag every line is sent with, which costs credits like the line itself. */
export const delivery = "[slowly]";

/** What speaking a line costs at most: a credit for each character, the delivery tag included. */
export function speechPrice(thai: string): Price {
  const characters = `${delivery} ${thai}`.length;
  return { characters, credits: characters };
}

/** What a transcript or an alignment costs at most: a credit for every two seconds begun. */
export function listeningPrice(seconds: number): Price {
  return { characters: 0, credits: Math.max(1, Math.ceil(seconds / 2)) };
}
