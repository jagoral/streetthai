import { particleScript } from "@streetthai/content";
import { spokenVariants } from "./data/thai-rules.ts";
import type { LineUse } from "./parse/evidence.ts";

/** A line without its spaces and its closing particle, in one spelling for each word. */
export function lineKey(thai: string): string {
  return withoutEnding(oneSpelling(thai));
}

/** Thai letters only, in one spelling for each word. */
export function oneSpelling(thai: string): string {
  return spokenVariants.reduce(
    (text, [heard, written]) => text.replaceAll(heard, written),
    thai.replaceAll(/[^\u0E00-\u0E7F]/gu, "").replaceAll("\u0E4D\u0E32", "\u0E33"),
  );
}

/**
 * Counts in subtitles how often each line is said, and whether its words are far more common in another
 * order. Subtitles are often translated, so this is a sign and never a proof.
 */
export async function subtitleUse(
  lines: readonly (readonly string[])[],
  subtitles: AsyncIterable<string>,
): Promise<ReadonlyMap<string, LineUse>> {
  const spoken = lines.map((words) => words.map(oneSpelling));
  const counter = new Counter(
    spoken.flatMap((words) => [
      words.join(""),
      ...[words, ...swaps(words)].flatMap((order) => pairs(order)),
    ]),
  );
  for await (const subtitle of subtitles) counter.read(subtitle);
  return new Map(
    spoken.map((words) => {
      const line = words.join("");
      const own = weakest(words, counter);
      const commoner = swaps(words)
        .map((order) => ({ order, said: weakest(order, counter) }))
        .filter(({ said }) => said >= fewestForAnOrder && said >= timesMore * Math.max(1, own))
        .toSorted((one, other) => other.said - one.said)[0];
      const use = { ...counter.of(line), commonerOrder: commoner?.order.join(" ") ?? null };
      return [line, use] as const;
    }),
  );
}

const fewestForAnOrder = 20;
const timesMore = 5;

/** The line with two neighbours changed over, once for each pair. */
function swaps(words: readonly string[]): readonly (readonly string[])[] {
  return words.slice(1).flatMap((second, index) => {
    const first = words[index];
    if (first === undefined || first === second) return [];
    return [words.toSpliced(index, 2, second, first)];
  });
}

function pairs(words: readonly string[]): readonly string[] {
  return words.slice(1).map((second, index) => `${words[index]}${second}`);
}

/** How often the rarest pair of neighbours is said. */
function weakest(words: readonly string[], counter: Counter): number {
  return Math.min(...pairs(words).map((pair) => counter.of(pair).within));
}

function withoutEnding(thai: string): string {
  const ending = Object.values(particleScript).find((particle) => thai.endsWith(particle));
  return ending === undefined ? thai : thai.slice(0, -ending.length);
}

const thaiBlock = 0x0e00;
const letters = 128;

/** Finds many texts in one pass over each line. Every text is a path through one table of letters. */
class Counter {
  readonly #ids = new Map<string, number>();
  readonly #next: number[] = Array.from({ length: letters }, () => 0);
  readonly #endOf: number[] = [-1];
  readonly #within: number[] = [];
  readonly #whole: number[] = [];
  readonly #lastLine: number[] = [];
  #line = 0;

  constructor(texts: readonly string[]) {
    for (const text of texts) if (text !== "" && !this.#ids.has(text)) this.#add(text);
  }

  of(text: string): Pick<LineUse, "whole" | "within"> {
    const id = this.#ids.get(text);
    if (id === undefined) return { whole: 0, within: 0 };
    return { whole: this.#whole[id] ?? 0, within: this.#within[id] ?? 0 };
  }

  read(subtitle: string): void {
    const text = oneSpelling(subtitle);
    this.#line += 1;
    for (let start = 0; start < text.length; start += 1) {
      let node = 0;
      for (let at = start; at < text.length; at += 1) {
        node = this.#next[node * letters + text.charCodeAt(at) - thaiBlock] ?? 0;
        if (node === 0) break;
        const id = this.#endOf[node] ?? -1;
        if (id >= 0 && this.#lastLine[id] !== this.#line) {
          this.#lastLine[id] = this.#line;
          this.#within[id] = (this.#within[id] ?? 0) + 1;
        }
      }
    }
    const whole = this.#ids.get(text) ?? this.#ids.get(withoutEnding(text));
    if (whole !== undefined) this.#whole[whole] = (this.#whole[whole] ?? 0) + 1;
  }

  #add(text: string): void {
    let node = 0;
    for (const letter of text) {
      const slot = node * letters + letter.charCodeAt(0) - thaiBlock;
      if (this.#next[slot] === 0) {
        this.#next[slot] = this.#endOf.length;
        this.#endOf.push(-1);
        for (let each = 0; each < letters; each += 1) this.#next.push(0);
      }
      node = this.#next[slot] ?? 0;
    }
    const id = this.#ids.size;
    this.#ids.set(text, id);
    this.#endOf[node] = id;
    this.#within.push(0);
    this.#whole.push(0);
    this.#lastLine.push(0);
  }
}
