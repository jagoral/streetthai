import { particleScript } from "@streetthai/content";
import { secondReaders } from "./data/second-readers.ts";
import { isWanted, libraryItems, type LibraryItem } from "./library-item.ts";
import type { Library } from "./library.ts";
import { cardLines, type LibraryCard } from "./map-lines.ts";
import { ExportRefusedError } from "./parse/library-records.ts";
import { parseSecondReadAnswer, type SecondRead } from "./parse/second-reads.ts";
import { ownerPage } from "./review-page-data.ts";
import { situationOf } from "./reviewer-desk.ts";
import { isAboutAllergy } from "./safety.ts";

export type SecondReaderId = SecondRead["reader"];

/** A line as a second reader gets it. The code names the exact text, so an old answer fits no new one. */
export interface LineToRead {
  readonly code: string;
  readonly thai: string;
  readonly situation: string;
  readonly intent: string;
  readonly meaning: string;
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
  return readable(library).flatMap(({ item, card, hash }) => {
    const entry = entries.get(item.id);
    if (entry === undefined || !topicIds.includes(item.topic.id)) return [];
    if (item.secondReads.some((read) => read.reader === reader)) return [];
    const { intent, meaning } = entry;
    const situation = situationOf(item.brief);
    const said = meaning ?? intent;
    return thaiOf(card).map((thai, index) => {
      const code = codeOf(hash, index);
      if (index === 0) return { code, thai, situation, intent, meaning: said };
      const asked = `An answer the learner may hear after "${said}"`;
      const reply = entry.replies[index - 1]?.meaning ?? "";
      return { code, thai, situation, intent: asked, meaning: reply };
    });
  });
}

/**
 * Adds the marks of a second reader to the exact texts they read. An answer that names an unknown text,
 * or leaves out a line of an item, is refused as a whole.
 */
export function takeSecondReads(library: Library, file: string): Library["secondReads"] {
  const { reader, date, marks, problems } = parseSecondReadAnswer(file);
  const reads = new Map(Object.entries(library.secondReads));
  const left = new Set([...Object.keys(marks), ...Object.keys(problems)]);
  const faults: string[] = [];
  for (const { item, card, hash } of readable(library)) {
    const codes = thaiOf(card).map((_, index) => codeOf(hash, index));
    if (!codes.some((code) => left.has(code))) continue;
    const lines = codes.flatMap((code) => {
      left.delete(code);
      const given = marks[code];
      const problem = problems[code] ?? null;
      if (given === undefined) faults.push(`${item.id}: ${code} has no marks.`);
      if (given !== undefined && losesPoints(given) !== (problem !== null)) {
        faults.push(`${item.id}: ${code} needs a problem exactly when it loses a point.`);
      }
      return given === undefined ? [] : [{ marks: given, problem }];
    });
    reads.set(item.id, [...(reads.get(item.id) ?? []), { textHash: hash, reader, lines, date }]);
  }
  faults.push(...[...left].map((code) => `${code} is no text of the library now.`));
  if (faults.length > 0) throw new ExportRefusedError(faults);
  return Object.fromEntries([...reads].toSorted(([one], [other]) => (one < other ? -1 : 1)));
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
export function secondReadDoubts({ secondReads }: LibraryItem): SecondReadDoubts {
  const serious: string[] = [];
  const small: string[] = [];
  for (const [reader, { name }] of Object.entries(secondReaders)) {
    const read = secondReads.find((each) => each.reader === reader);
    if (read === undefined) serious.push(`${name} has not read this text.`);
    for (const [index, { marks, problem }] of (read?.lines ?? []).entries()) {
      if (problem === null) continue;
      const said = `${name}, ${index === 0 ? "line" : `reply ${index}`}: ${problem}`;
      if (marks.includes("0") || lostPoints(marks) >= 2) serious.push(said);
      else small.push(said);
    }
  }
  return { serious, small };
}

function losesPoints(marks: string): boolean {
  return lostPoints(marks) > 0;
}

function lostPoints(marks: string): number {
  return [...marks].reduce((lost, mark) => lost + 2 - Number(mark), 0);
}

function codeOf(hash: string, line: number): string {
  return `${hash.slice(0, 6)}.${line}`;
}

interface ReadableText {
  readonly item: LibraryItem;
  readonly card: LibraryCard;
  readonly hash: string;
}

function readable(library: Library): readonly ReadableText[] {
  return libraryItems(library)
    .flatMap((item) => {
      const { card, hash } = item;
      if (card === undefined || hash === undefined || !isWanted(item)) return [];
      return isAboutAllergy(card) ? [] : [{ item, card, hash }];
    })
    .toSorted((one, other) => (one.hash < other.hash ? -1 : 1));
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
