import type { StudioPack } from "@streetthai/content";
import type { LibrarySource } from "./library-source.ts";
import { LibraryFileError, libraryFiles } from "./library.ts";
import { mapPackLines } from "./map-lines.ts";
import { parseSpending, type Spending } from "./parse/spending.ts";

/** What the owner allows the library to cost in ElevenLabs credits, all Topics and runs together. */
export const creditLimit = 20_000;

/** Thrown before a call or a Topic that could pass `creditLimit`. Nothing is sent. */
export class CreditLimitError extends Error {
  constructor(what: string, wanted: number, spent: number) {
    super(
      `${what} can cost ${wanted} credits, and ${spent} of the ${creditLimit} are spent. Only the owner raises the limit.`,
    );
    this.name = "CreditLimitError";
  }
}

/** A call that costs credits. `credits` is null when the vendor does not say what it cost. */
export type PaidCall<Value> = () => Promise<{
  readonly value: Value;
  readonly credits: number | null;
}>;

/**
 * Counts what every ElevenLabs call costs and stops before the limit. Every call books its highest cost
 * first and settles it afterwards, so calls at the same time cannot pass the limit together. A call that
 * failed keeps its booking, because the vendor may have charged it.
 */
export class CreditMeter {
  readonly #before: Spending;
  readonly #run: string;
  readonly #save: (spending: Spending) => Promise<void>;
  #characters = 0;
  #credits = 0;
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

  /** Makes a call that says `characters`, or none when it only listens. */
  async pay<Value>(what: string, characters: number, call: PaidCall<Value>): Promise<Value> {
    const booked = Math.max(listeningCredits, characters);
    this.check(what, booked);
    this.#credits += booked;
    await this.#keep();
    const { value, credits } = await call();
    this.#credits += (credits ?? booked) - booked;
    this.#characters += characters;
    await this.#keep();
    return value;
  }

  #keep(): Promise<void> {
    const count = { characters: this.#characters, credits: this.#credits };
    const spending = { ...this.#before, [this.#run]: count };
    this.#saved = this.#saved.then(() => this.#save(spending));
    return this.#saved;
  }
}

/**
 * What was spent before, on `main` and in this working copy together. A run that both know counts once,
 * with its higher count.
 */
export async function earlierSpending(sources: readonly LibrarySource[]): Promise<Spending> {
  const runs = new Map<string, Spending[string]>();
  for (const source of sources) {
    const file = await source.read(libraryFiles.spending);
    if (file === undefined) throw new LibraryFileError(libraryFiles.spending);
    for (const [run, count] of Object.entries(parseSpending(file))) {
      const known = runs.get(run);
      if (known === undefined || known.credits < count.credits) runs.set(run, count);
    }
  }
  return Object.fromEntries([...runs].toSorted(([one], [other]) => (one < other ? -1 : 1)));
}

/** What the clips that `pack` still lacks will cost, by what a character cost so far. */
export async function estimatedCredits(pack: StudioPack, spent: Spending): Promise<number> {
  let characters = 0;
  let calls = 0;
  await mapPackLines(pack, async (line, { rides }) => {
    if (line.clip === undefined) {
      characters += spokenCharacters(line.thai);
      calls += rides ? 2 : 1;
    } else if (rides && line.clip.timing === undefined) calls += 1;
    return line;
  });
  const said = Object.values(spent).reduce((total, run) => total + run.characters, 0);
  const each = said === 0 ? 1 : creditsOf(spent) / said;
  return Math.ceil(characters * each) + calls * listeningCredits;
}

export function creditsOf(spending: Spending): number {
  return Object.values(spending).reduce((total, { credits }) => total + credits, 0);
}

/** The tag every line is sent with, which costs credits like the line itself. */
export const delivery = "[slowly]";

/** What a line is billed for: its characters and the delivery tag before them. */
export function spokenCharacters(thai: string): number {
  return `${delivery} ${thai}`.length;
}

/** What a transcript or an alignment of one short clip costs at most. */
const listeningCredits = 1;
