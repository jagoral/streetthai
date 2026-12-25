import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { replyCheckRules, replyWritingRules } from "./data/reply-instructions.ts";
import type { Library } from "./library.ts";
import { parseGenerated } from "./parse/generated.ts";
import {
  checkedAnswerSchema,
  writtenMeaningsSchema,
  type ReplyMeanings,
} from "./parse/reply-meanings.ts";
import { repliesWithoutMeanings, type OpenReply } from "./reply-meanings.ts";

/** What waits next for the replies of a Topic. */
export type ReplyStep = "write" | "check" | "done";

export interface ReplyDesk {
  readonly step: ReplyStep;
  /** How many replies wait for that step. */
  readonly waiting: number;
  /** Word Meanings that another reader found right just now. */
  readonly accepted: ReplyMeanings;
  /** Why an answer was not taken. It stays on the desk, to be corrected. */
  readonly problems: readonly string[];
}

/** Which Topic moves on, and the day its checked meanings are stored with. */
export interface ReplyRound {
  readonly topicId: string;
  readonly date: string;
}

/**
 * Moves the replies of one Topic a step on. A writer answers `<topic>.words.md`, then another reader
 * answers `<topic>.check.md`. Only meanings that reader calls "ok" are accepted; the others are asked
 * for again with the reason. What the reader saw is kept apart, so a later change of the first answer
 * is never taken for checked.
 */
export async function deskOfReplies(
  folder: string,
  library: Library,
  { topicId, date }: ReplyRound,
): Promise<ReplyDesk> {
  const path = (ending: string) => join(folder, `${topicId}.${ending}`);
  const open = repliesWithoutMeanings(library, topicId);
  const ask = async (replies: readonly OpenReply[], refused: Refused = new Map()) => {
    await Promise.all(endings.map((ending) => rm(path(ending), { force: true })));
    if (replies.length === 0) return { step: "done", waiting: 0 } as const;
    await save(folder, path("words.md"), wordsRequest(topicId, replies, refused));
    return { step: "write", waiting: replies.length } as const;
  };

  if (existsSync(path("shown.json"))) {
    const shown = parseGenerated(writtenMeaningsSchema, await readFile(path("shown.json"), "utf8"));
    if (!shown.ok) return { ...(await ask(open)), accepted: {}, problems: shown.problems };
    const checked = open.filter(({ code }) => shown.value[code] !== undefined);
    const waits = { step: "check", waiting: checked.length, accepted: {} } as const;
    if (!existsSync(path("check.json"))) return { ...waits, problems: [] };
    const answer = parseGenerated(checkedAnswerSchema, await readFile(path("check.json"), "utf8"));
    const problems = answer.ok
      ? checked.flatMap(({ code }) =>
          answer.value[code] === undefined ? [`${code}: missing.`] : [],
        )
      : answer.problems;
    if (!answer.ok || problems.length > 0) return { ...waits, problems };
    const right = checked.filter(({ code }) => answer.value[code] === "ok");
    const accepted = Object.fromEntries(
      right.map(({ hash, code, thai }) => [
        hash,
        { thai, wordMeanings: shown.value[code] ?? [], date },
      ]),
    );
    const refused = new Map(
      checked.flatMap(({ code }) => {
        const why = answer.value[code];
        return why === undefined || why === "ok"
          ? []
          : [[code, `${(shown.value[code] ?? []).join(" · ")}. ${why}`] as const];
      }),
    );
    const left = open.filter((reply) => !right.includes(reply));
    return { ...(await ask(left, refused)), accepted, problems: [] };
  }

  if (!existsSync(path("words.json"))) {
    if (open.length > 0 && existsSync(path("words.md"))) {
      return { step: "write", waiting: open.length, accepted: {}, problems: [] };
    }
    return { ...(await ask(open)), accepted: {}, problems: [] };
  }
  const answer = parseGenerated(writtenMeaningsSchema, await readFile(path("words.json"), "utf8"));
  const problems = answer.ok
    ? open.flatMap(({ code, words }) => {
        const given = answer.value[code]?.length ?? 0;
        return given === words.length
          ? []
          : [`${code}: ${words.length} words and ${given} meanings.`];
      })
    : answer.problems;
  if (!answer.ok || problems.length > 0) {
    return { step: "write", waiting: open.length, accepted: {}, problems };
  }
  const shown = Object.fromEntries(open.map(({ code }) => [code, answer.value[code] ?? []]));
  await save(folder, path("check.md"), checkRequest(topicId, open, shown));
  await save(folder, path("shown.json"), `${JSON.stringify(shown, null, 2)}\n`);
  return { step: "check", waiting: open.length, accepted: {}, problems: [] };
}

/** The meanings a checker refused with the reason, by the code of the reply. */
type Refused = ReadonlyMap<string, string>;

const endings = ["words.md", "words.json", "check.md", "check.json", "shown.json"];

function wordsRequest(topicId: string, replies: readonly OpenReply[], refused: Refused): string {
  const asked = replies.map((reply) => {
    const why = refused.get(reply.code);
    const rows = reply.words.map(
      ({ thai, soundSpelling, elsewhere }) =>
        `- ${thai} (${soundSpelling})${elsewhere.length === 0 ? "" : `, elsewhere: ${elsewhere.join(" / ")}`}`,
    );
    return [heading(reply), ...rows, ...(why === undefined ? [] : [`Refused before: ${why}`])];
  });
  return request(replyWritingRules, asked, `${topicId}.words.json`);
}

function checkRequest(
  topicId: string,
  replies: readonly OpenReply[],
  shown: Readonly<Record<string, readonly string[]>>,
): string {
  const asked = replies.map((reply) => [
    heading(reply),
    ...reply.words.map(
      ({ thai, soundSpelling, elsewhere }, index) =>
        `- ${thai} (${soundSpelling}) = ${shown[reply.code]?.[index] ?? ""}${elsewhere.length === 0 ? "" : `, elsewhere: ${elsewhere.join(" / ")}`}`,
    ),
  ]);
  return request(replyCheckRules, asked, `${topicId}.check.json`);
}

function heading({ code, learnerSays, meaning, thai }: OpenReply): string {
  return `## ${code}\n${thai}\nThe whole answer: ${meaning}\nThe learner said: ${learnerSays}`;
}

function request(rules: string, asked: readonly (readonly string[])[], answer: string): string {
  const parts = asked.map((rows) => rows.join("\n"));
  return `${[rules, `Write your answer to ${answer}, beside this file.`, ...parts].join("\n\n")}\n`;
}

async function save(folder: string, file: string, content: string): Promise<void> {
  await mkdir(folder, { recursive: true });
  await writeFile(file, content);
}
