import { createContentCatalog, lineWords } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import {
  dayAnswerIds,
  dishAnswerIds,
  linesToRecord,
  nearLineIds,
  talkLineMeanings,
} from "@streetthai/content/talk-lines";
import { linesIn, type LineId } from "../index.ts";
import { street } from "../street.ts";
import type { LineToAsk } from "./act-questions.ts";

/** Every line that a talk can play or show: what its scripts name, the answers, and the lines that are nearly right. */
export async function linesToAsk(): Promise<readonly LineToAsk[]> {
  const meanings: Readonly<Record<LineId, string>> = { ...talkLineMeanings, ...linesToRecord };
  const ids: readonly LineId[] = [
    ...new Set([
      ...linesIn(street).map(({ line }) => line),
      ...Object.keys(meanings),
      ...[dayAnswerIds, dishAnswerIds, nearLineIds].flatMap((lists) => Object.values(lists).flat()),
    ]),
  ];
  const catalog = createContentCatalog("user-testing", committedLibrary);
  const recorded = await catalog.loadTalkLines(ids);
  return ids.map((id) => {
    const line = recorded.find(id, "female") ?? recorded.find(id, "male");
    return {
      id,
      meaning: line?.meaning ?? meanings[id] ?? "",
      ...(line !== undefined && { words: lineWords(line.spoken) }),
    };
  });
}
