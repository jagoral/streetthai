import { particleScript } from "@streetthai/content";
import { secondReaders } from "./data/second-readers.ts";
import { isWanted, libraryItems, type LibraryItem } from "./library-item.ts";
import type { Library } from "./library.ts";
import { cardLines, type LibraryCard } from "./map-lines.ts";
import { ExportRefusedError } from "./parse/library-records.ts";
import {
  checkedSecondReads,
  lostPoints,
  parseSecondReadAnswer,
  type SecondRead,
} from "./parse/second-reads.ts";
import { ownerPage } from "./review-page-data.ts";
import { situationOf, speakerIn } from "./reviewer-desk.ts";
import { isAboutAllergy } from "./safety.ts";
import { lineKey } from "./subtitle-counts.ts";
import { hashOf } from "./text-hash.ts";

export type SecondReaderId = SecondRead["reader"];

/** A line as a second reader gets it. The code names the item and its exact text, so an old answer fits no new one. */
export interface LineToRead {
  readonly code: string;
  readonly thai: string;
  readonly situation: string;
  /** Who says it, such as "The learner". */
  readonly speaker: string;
  readonly intent: string;
  readonly meaning: string;
}

/** Thrown when two lines would get one code, so an answer could reach the wrong item. */
export class SharedCodeError extends Error {
  constructor(code: string) {
    super(`Two lines have the code ${code}.`);
    this.name = "SharedCodeError";
  }
}

/** The lines of some Topics that `reader` has not read. A line on an allergy is never among them. */
export function linesToRead(
  library: Library,
  reader: SecondReaderId,
  topicIds: readonly string[],
): readonly LineToRead[] {
  const entries = new Map(
    ownerPage(library).topics.flatMap(({ items }) => items.map((entry) => [entry.id, entry])),
  );
  return readable(library).flatMap(({ item, card, codes }) => {
    const entry = entries.get(item.id);
    if (entry === undefined || !topicIds.includes(item.topic.id)) return [];
    if (item.secondReads.some((read) => read.reader === reader)) return [];
    const { intent, meaning } = entry;
    const situation = situationOf(item.brief);
    const speaker = speakerIn(item.brief);
    const said = meaning ?? intent;
    return thaiOf(card).map((thai, index) => {
      const code = codes[index] ?? "";
      if (index === 0) return { code, thai, situation, speaker, intent, meaning: said };
      const asked = `An answer the learner may hear after "${said}"`;
      const reply = entry.replies[index - 1]?.meaning ?? "";
      return { code, thai, situation, speaker, intent: asked, meaning: reply };
    });
  });
}

/**
 * Adds the answer of a second reader to the exact texts they read. One that names an unknown text,
 * leaves out a line of an item, or reads a text again is refused as a whole, so nobody can ask until a
 * failed text passes.
 */
export function takeSecondReads(library: Library, file: string): Library["secondReads"] {
  const { reader, date, marks, firsts, problems } = parseSecondReadAnswer(file);
  const reads = new Map(Object.entries(library.secondReads));
  const left = new Set([marks, firsts, problems].flatMap((each) => Object.keys(each)));
  const faults: string[] = [];
  for (const { item, hash, codes } of readable(library)) {
    if (!codes.some((code) => left.has(code))) continue;
    if (item.secondReads.some((read) => read.reader === reader)) {
      faults.push(`${item.id}: this reader has read this text.`);
    }
    const lines = codes.flatMap((code) => {
      left.delete(code);
      const given = marks[code];
      const first = firsts[code];
      if (given === undefined || first === undefined) {
        faults.push(`${item.id}: ${code} has no marks or no first answer.`);
        return [];
      }
      return [{ marks: given, first, problem: problems[code] ?? null }];
    });
    reads.set(item.id, [...(reads.get(item.id) ?? []), { textHash: hash, reader, lines, date }]);
  }
  faults.push(...[...left].map((code) => `${code} is no text of the library now.`));
  if (faults.length > 0) throw new ExportRefusedError(faults);
  return checkedSecondReads(
    Object.fromEntries([...reads].toSorted(([one], [other]) => (one < other ? -1 : 1))),
  );
}

/** What the second readers hold against a text. */
export interface SecondReadDoubts {
  readonly serious: readonly string[];
  readonly small: readonly string[];
}

/**
 * A line fails for any 0 and for two points lost. One reader that fails it is enough: readers who
 * disagree are never settled by a majority.
 */
export function secondReadDoubts({ card, secondReads }: LibraryItem): SecondReadDoubts {
  const serious: string[] = [];
  const small: string[] = [];
  if (card === undefined) return { serious, small };
  const ours = thaiOf(card);
  for (const [reader, { name, firstFile }] of Object.entries(secondReaders)) {
    const lines = secondReads.find((each) => each.reader === reader)?.lines ?? [];
    if (lines.length !== ours.length) serious.push(`${name} has not read this text.`);
    for (const [index, { marks, problem, first }] of lines.entries()) {
      const said = `${name}, ${index === 0 ? "line" : `reply ${index}`}: ${problem}`;
      if (marks.includes("0") || lostPoints(marks) >= 2) serious.push(said);
      else if (problem !== null) small.push(said);
      if (firstFile === "situations" && index === 0 && !saysOurs(first, card)) {
        small.push(`${name} would say "${first}".`);
      }
    }
  }
  return { serious, small };
}

/** Whether a line has the words of the card in either voice. Its particle and spaces do not count. */
function saysOurs(thai: string, card: LibraryCard): boolean {
  const { male, female } = "slug" in card ? card.sentences : card.lines;
  return [male, female].some((line) => line !== undefined && lineKey(line.thai) === lineKey(thai));
}

interface ReadableText {
  readonly item: LibraryItem;
  readonly card: LibraryCard;
  readonly hash: string;
  /** The code of each line, in the order of `thaiOf`. */
  readonly codes: readonly string[];
}

function readable(library: Library): readonly ReadableText[] {
  const texts = libraryItems(library)
    .flatMap((item) => {
      const { id, card, hash } = item;
      if (card === undefined || hash === undefined || !isWanted(item)) return [];
      if (isAboutAllergy(card)) return [];
      const name = hashOf({ id, hash }).slice(0, 6);
      return [{ item, card, hash, codes: thaiOf(card).map((_, index) => `${name}.${index}`) }];
    })
    .toSorted((one, other) => (one.hash < other.hash ? -1 : 1));
  const codes = new Set<string>();
  for (const code of texts.flatMap((each) => each.codes)) {
    if (codes.has(code)) throw new SharedCodeError(code);
    codes.add(code);
  }
  return texts;
}

/** Each line of a card in both voices, written once with both endings where only those differ. */
function thaiOf(card: LibraryCard): readonly string[] {
  const lines = new Map<string, string[]>();
  for (const { name, voice, line } of cardLines(card)) {
    const place = name.slice(0, -voice.length);
    lines.set(place, [...(lines.get(place) ?? []), line.thai]);
  }
  return [...lines.values()].map(([male = "", female = male]) => {
    if (male === female) return male;
    const [one, other] = [male, female].map(splitEnding);
    return one !== undefined && other !== undefined && one.body === other.body
      ? `${one.body} [${one.ending} / ${other.ending}]`
      : `${male} / ${female}`;
  });
}

function splitEnding(thai: string) {
  const ending = Object.values(particleScript).find((particle) => thai.endsWith(particle)) ?? "";
  return { body: thai.slice(0, thai.length - ending.length), ending };
}
