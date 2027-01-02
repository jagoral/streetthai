import { createContentCatalog, lineWords, type WordedLine } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import {
  dayAnswerIds,
  dishAnswerIds,
  linesToRecord,
  nearLineIds,
  talkLineMeanings,
} from "@streetthai/content/talk-lines";
import { pictureOf } from "@streetthai/content/word-pictures";
import { linesIn, type LineId } from "../index.ts";
import { street } from "../street.ts";
import type { LineToAsk } from "./act-questions.ts";

/**
 * Every line that a talk can play or show: what its scripts name, the answers, and the lines that are nearly right. And
 * every phrase, because each one plays beside the shelf of *Phrases*.
 */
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
  const others = catalog.phrases.filter(({ id }) => !ids.includes(id));
  const phrases = await Promise.all(
    others.map(async ({ id, meaning }) => {
      const spoken = (await catalog.getPhrase(id))?.lines.female;
      return lineToAsk(id, meaning, spoken);
    }),
  );
  const inTalks = ids.map((id) => {
    const line = recorded.find(id, "female") ?? recorded.find(id, "male");
    return lineToAsk(id, line?.meaning ?? meanings[id] ?? "", line?.spoken);
  });
  return [...inTalks, ...phrases];
}

function lineToAsk(id: LineId, meaning: string, spoken: WordedLine | undefined): LineToAsk {
  if (spoken === undefined) return { id, meaning };
  return { id, meaning, spoken, words: lineWords(spoken), picture: pictureOf(spoken)?.picture };
}
