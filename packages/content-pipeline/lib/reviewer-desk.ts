import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { reviewRules, translateRules } from "./data/review-instructions.ts";
import { isWanted, libraryItems, type LibraryItem } from "./library-item.ts";
import type { Library } from "./library.ts";
import {
  backTranslationSchema,
  reviewAnswerSchema,
  type BackTranslation,
  type Review,
} from "./parse/library-records.ts";
import { parseGenerated } from "./parse/generated.ts";
import { speakerOf } from "./prompts.ts";
import { ownerPage, type ReviewEntry } from "./review-page-data.ts";

export interface ReviewRequests {
  /** Ids whose Thai waits to be translated back. */
  readonly toTranslate: readonly string[];
  /** Ids that were translated back and wait for their scores. */
  readonly toScore: readonly string[];
}

/**
 * Puts a request on the desk for every text the blind reviewer has not read. The first request holds
 * the Thai alone, under a name that gives nothing away. The request that shows the intent is written
 * only once the back-translation is there.
 */
export async function askReviewer(folder: string, library: Library): Promise<ReviewRequests> {
  const toTranslate: string[] = [];
  const toScore: string[] = [];
  for (const { item, entry, name } of unreviewed(library)) {
    const translation = await readTranslation(folder, name, entry);
    if (translation === undefined) {
      await save(folder, `${name}.translate.md`, translateRequest(name, entry));
      toTranslate.push(item.id);
    } else {
      await save(folder, `${name}.score.md`, scoreRequest(name, item, entry, translation));
      toScore.push(item.id);
    }
  }
  return { toTranslate, toScore };
}

export interface TakenReviews {
  readonly reviews: Library["reviews"];
  readonly taken: readonly string[];
  /** What is wrong with an answer, by id. A bad answer is removed, so it is asked for again. */
  readonly refused: ReadonlyMap<string, readonly string[]>;
}

/** Reads the scores on the desk into reviews. `dateOf` gives the day a file was written. */
export async function takeReviews(
  folder: string,
  library: Library,
  dateOf: (file: string) => Promise<string>,
): Promise<TakenReviews> {
  const reviews = new Map(Object.entries(library.reviews));
  const taken: string[] = [];
  const refused = new Map<string, readonly string[]>();
  for (const { item, entry, name } of unreviewed(library)) {
    const translation = await readTranslation(folder, name, entry);
    if (translation === undefined && existsSync(join(folder, `${name}.translate.json`))) {
      refused.set(item.id, ["The back-translation does not fit the request."]);
      await rm(join(folder, `${name}.translate.json`));
    }
    const file = join(folder, `${name}.score.json`);
    if (translation === undefined || !existsSync(file)) continue;
    const answer = parseGenerated(reviewAnswerSchema, await readFile(file, "utf8"));
    if (!answer.ok) {
      refused.set(item.id, answer.problems);
      await rm(file);
      continue;
    }
    const review: Review = {
      textHash: item.hash,
      backTranslation: translation,
      ...answer.value,
      date: await dateOf(file),
    };
    reviews.set(item.id, [...(reviews.get(item.id) ?? []), review]);
    taken.push(name);
  }
  return {
    reviews: Object.fromEntries([...reviews].toSorted(([one], [other]) => (one < other ? -1 : 1))),
    taken,
    refused,
  };
}

/** Clears the desk of reviews that are stored. Call it only after storing them. */
export async function clearReviews(folder: string, names: readonly string[]): Promise<void> {
  const endings = ["translate.md", "translate.json", "score.md", "score.json"];
  await Promise.all(
    names.flatMap((name) =>
      endings.map((ending) => rm(join(folder, `${name}.${ending}`), { force: true })),
    ),
  );
}

interface UnreviewedText {
  readonly item: LibraryItem & HashedItem;
  readonly entry: ReviewEntry;
  /** The hash of the text, because an id such as `less-spicy` would give the meaning away. */
  readonly name: string;
}

interface HashedItem {
  readonly hash: string;
}

function unreviewed(library: Library): readonly UnreviewedText[] {
  const entries = new Map(
    ownerPage(library).topics.flatMap(({ items }) => items.map((entry) => [entry.id, entry])),
  );
  return libraryItems(library).flatMap((item) => {
    const entry = entries.get(item.id);
    const { hash, review } = item;
    if (hash === undefined || review !== undefined || entry === undefined) return [];
    if (!isWanted(item)) return [];
    return [{ item: { ...item, hash }, entry, name: hash.slice(0, 16) }];
  });
}

async function readTranslation(
  folder: string,
  name: string,
  { replies }: ReviewEntry,
): Promise<BackTranslation | undefined> {
  const file = join(folder, `${name}.translate.json`);
  if (!existsSync(file)) return undefined;
  const answer = parseGenerated(backTranslationSchema, await readFile(file, "utf8"));
  return answer.ok && answer.value.replies.length === replies.length ? answer.value : undefined;
}

function translateRequest(name: string, { line, replies }: ReviewEntry): string {
  return `${[
    translateRules,
    `Line: ${line?.thai ?? ""}`,
    ...replies.map(({ thai }, index) => `Reply ${index + 1}: ${thai}`),
    `Write your answer to ${name}.translate.json.`,
  ].join("\n\n")}\n`;
}

function scoreRequest(
  name: string,
  { brief }: LibraryItem,
  entry: ReviewEntry,
  translation: BackTranslation,
): string {
  const { intent, meaning, tip, cue, line, female, replies } = entry;
  const facts = [
    ["Where it is said", situationOf(brief)],
    [`${speakerIn(brief)} wants to`, intent],
    ["Meaning on the card", meaning],
    ["Said when", cue],
    ["Tip", tip],
    ["Thai", line?.thai],
    ["Word Meanings", line?.wordMeanings.join(" · ") || undefined],
    ["A woman says", female?.thai],
    ["You translated it as", translation.line],
    ...replies.flatMap(({ thai, meaning: replyMeaning }, index) => [
      [`Reply ${index + 1}`, `${thai} (${replyMeaning})`],
      ["You translated it as", translation.replies[index]],
    ]),
  ];
  return `${[
    reviewRules,
    ...facts.flatMap(([label, value]) =>
      value === null || value === undefined ? [] : [`${label}: ${value}`],
    ),
    `Write your answer to ${name}.score.json.`,
  ].join("\n\n")}\n`;
}

/** Without this a reviewer cannot know why a line holds more than its meaning, or a single word. */
export function situationOf(brief: LibraryItem["brief"]): string {
  switch (brief.kind) {
    case "price":
      return `${brief.situation}. A listening drill: a few natural words may stand around the amount.`;
    case "dish":
      return "A customer orders one portion at a food stall. The card shows the name of the dish and one English line about it.";
    case "phrase":
    case "word":
      return brief.situation;
  }
}

/** Who says the line of an item. */
export function speakerIn(brief: LibraryItem["brief"]): string {
  return speakerOf(brief.kind === "word" ? brief : {});
}

async function save(folder: string, path: string, content: string): Promise<void> {
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, path), content);
}
