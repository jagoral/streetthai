import { wholeTalk, type TalkRecord } from "@streetthai/talk";
import type { DailyTalk } from "./daily-talk.ts";
import { bigTalkInDays } from "./scenes.ts";
import { talkWorld, type LearnerNow, type TalkTexts } from "./talk-world.ts";
import { factWriter } from "./write-fact.ts";

export interface TalkToChange {
  readonly dailyTalk: Pick<DailyTalk, "store" | "lineMemory" | "talksDone" | "diary">;
  readonly texts: TalkTexts;
  readonly learner: LearnerNow;
}

/** One tap of a talk: changes the stored record, and writes what it owes to the line memory, the Evenings and the diary. */
export function changeTalk(
  { dailyTalk, texts, learner }: TalkToChange,
  next: (before: TalkRecord) => TalkRecord,
): void {
  const { store, lineMemory, talksDone, diary } = dailyTalk;
  const whoWas = (talk: string) =>
    wholeTalk(store.read(), talkWorld(texts, learner, undefined), talk).find(
      ({ by }) => by !== undefined,
    )?.by?.name;
  const write = factWriter({
    lineMemory,
    talksDone,
    diary,
    lines: texts.lines,
    voice: learner.voice,
    bigTalk: (talk) => ({ ...bigTalkInDays(talk), to: whoWas(talk) ?? "the street" }),
  });
  store.change(next, write);
}
