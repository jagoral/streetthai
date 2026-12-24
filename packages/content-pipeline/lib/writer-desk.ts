import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { BriefedItem } from "./briefed-items.ts";
import { writingRules } from "./data/instructions.ts";
import type { LibraryTexts } from "./parse/library-texts.ts";
import { parseWriterTask, type WriterTask } from "./parse/writer-task.ts";

/** An item is asked for this many times. After that its brief is at fault, not the writer. */
export const maxWriterAttempts = 3;

/**
 * The folder through which code and the writing subagents talk. Code writes `rules/<kind>.md` and
 * `requests/<id>.md`; a subagent writes `answers/<id>.json`. Nobody edits an answer.
 */
export interface WriterDesk {
  readonly folder: string;
  readonly items: readonly BriefedItem[];
}

export interface AskedItems {
  /** Items with a request on the desk that waits for an answer. */
  readonly asked: readonly string[];
  /** Items that failed too often: change the brief, or hold or cut the item. */
  readonly stuck: readonly string[];
}

/** Why each item is written, by id. An item with no particular reason has an empty list. */
export type WriterReasons = ReadonlyMap<string, readonly string[]>;

/**
 * Puts a request on the desk for every item in `wanted`. A changed brief or reason starts afresh, and
 * an answer to the earlier request is thrown away.
 */
export async function askWriters(desk: WriterDesk, wanted: WriterReasons): Promise<AskedItems> {
  await writeRules(desk.folder);
  const asked: string[] = [];
  const stuck: string[] = [];
  for (const item of desk.items) {
    const reasons = wanted.get(item.id);
    if (reasons === undefined) continue;
    const earlier = await readTask(desk.folder, item.id);
    const isSame =
      earlier?.prompt === item.prompt && earlier.reasons.join("\n") === reasons.join("\n");
    const task = isSame ? earlier : { prompt: item.prompt, reasons, rejected: [] };
    if (!isSame) await rm(join(desk.folder, `answers/${item.id}.json`), { force: true });
    await putTask(desk.folder, item, task);
    (task.rejected.length < maxWriterAttempts ? asked : stuck).push(item.id);
  }
  return { asked, stuck };
}

export interface TakenAnswers extends AskedItems {
  /** The new checked answers, by id. */
  readonly accepted: LibraryTexts;
  /** The problems of each answer that was thrown away and asked for again. */
  readonly rejected: ReadonlyMap<string, readonly string[]>;
  /** Answers to things nobody asked for, or to a brief that changed since, left where they are. */
  readonly unasked: readonly string[];
}

/** Checks every answer on the desk. A bad one is thrown away and asked for again. */
export async function takeAnswers({ folder, items }: WriterDesk): Promise<TakenAnswers> {
  const accepted = new Map<string, string>();
  const rejected = new Map<string, readonly string[]>();
  const asked: string[] = [];
  const stuck: string[] = [];
  const unasked: string[] = [];
  for (const file of await jsonFiles(join(folder, "answers"))) {
    const id = file.slice(0, -".json".length);
    const item = items.find((candidate) => candidate.id === id);
    const task = await readTask(folder, id);
    if (
      item === undefined ||
      task === undefined ||
      task.prompt !== item.prompt ||
      task.rejected.length >= maxWriterAttempts
    ) {
      unasked.push(id);
      continue;
    }
    const answer = await readFile(join(folder, "answers", file), "utf8");
    const check = item.check(answer);
    if (check.ok) {
      accepted.set(id, answer);
      continue;
    }
    rejected.set(id, check.problems);
    const next = {
      ...task,
      rejected: [...task.rejected, { answer, problems: check.problems }],
    };
    await putTask(folder, item, next);
    await rm(join(folder, "answers", file));
    (next.rejected.length < maxWriterAttempts ? asked : stuck).push(id);
  }
  return { accepted, rejected, asked, stuck, unasked };
}

/** Clears the desk of items whose answers are stored. Call it only after storing them. */
export async function clearAnswered(folder: string, ids: Iterable<string>): Promise<void> {
  for (const id of ids) {
    await Promise.all(
      [`answers/${id}.json`, `requests/${id}.md`, `tasks/${id}.json`].map((path) =>
        rm(join(folder, path), { force: true }),
      ),
    );
  }
}

function writerRequest(item: BriefedItem, task: WriterTask): string {
  return `${[
    `# ${item.id}`,
    `Read ../rules/${item.kind}.md first, then write ../answers/${item.id}.json for this brief.`,
    item.prompt,
    ...section("This item is written again, because:", task.reasons),
    ...section(
      "Earlier versions were thrown away. Write a new one without these problems:",
      task.rejected.flatMap(({ problems }) => problems),
    ),
  ].join("\n\n")}\n`;
}

function section(title: string, lines: readonly string[]): readonly string[] {
  if (lines.length === 0) return [];
  return [[title, ...[...new Set(lines)].map((line) => `- ${line}`)].join("\n")];
}

async function putTask(folder: string, item: BriefedItem, task: WriterTask): Promise<void> {
  await save(folder, `tasks/${item.id}.json`, `${JSON.stringify(task, null, 2)}\n`);
  if (task.rejected.length < maxWriterAttempts) {
    await save(folder, `requests/${item.id}.md`, writerRequest(item, task));
  } else {
    await rm(join(folder, `requests/${item.id}.md`), { force: true });
  }
}

async function readTask(folder: string, id: string): Promise<WriterTask | undefined> {
  const file = join(folder, "tasks", `${id}.json`);
  return existsSync(file) ? parseWriterTask(await readFile(file, "utf8")) : undefined;
}

async function writeRules(folder: string): Promise<void> {
  for (const [kind, rules] of Object.entries(writingRules)) {
    await save(folder, `rules/${kind}.md`, `${rules}\n`);
  }
}

async function save(folder: string, path: string, content: string): Promise<void> {
  const target = join(folder, path);
  await mkdir(join(target, ".."), { recursive: true });
  await writeFile(target, content);
}

async function jsonFiles(folder: string): Promise<readonly string[]> {
  if (!existsSync(folder)) return [];
  return (await readdir(folder)).filter((file) => file.endsWith(".json")).toSorted();
}
