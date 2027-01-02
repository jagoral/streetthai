import type { Voice } from "@streetthai/content";
import { afterFirstVisit } from "@streetthai/talk";
import { useCallback, useSyncExternalStore } from "react";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";
import { changeTalk } from "../talk-page/change-talk.ts";
import type { DailyTalk } from "../talk-page/daily-talk.ts";
import { talkWorld, type LearnerNow, type TalkTexts } from "../talk-page/talk-world.ts";
import { bananaInDays } from "./banana-in-days.ts";
import type { FirstVisitStore } from "./first-visit-store.ts";
import {
  afterEvent,
  newLinesOf,
  taughtLines,
  type FirstVisit,
  type VisitEvent,
  type VisitFact,
  type VisitNow,
} from "./visit-run.ts";

export interface VisitSource {
  readonly dailyTalk: DailyTalk;
  /** What the engine needs to go on with Evening 2. */
  readonly texts: TalkTexts;
  readonly learner: LearnerNow;
  /** The voice of the polite word, once the Learner has chosen it. */
  readonly polite: Voice | undefined;
  readonly choosePolite: (voice: Voice) => void;
}

/** The visit that is stored, and how a tap changes it. What a tap has to write elsewhere is written before the next screen. */
export function useVisit({ dailyTalk, texts, learner, polite, choosePolite }: VisitSource) {
  const { firstVisit, switches, diary } = dailyTalk;
  const visit = useSyncExternalStore(firstVisit.subscribe, firstVisit.read, firstVisit.read);
  const isOff = useDeviceSwitch(switches.soundOff);
  const now = useCallback(
    (): VisitNow => ({ day: diary.today(), voice: polite, isHeard: !isOff }),
    [diary, isOff, polite],
  );
  const send = useCallback(
    (event: VisitEvent): FirstVisit | undefined => {
      const before = firstVisit.read();
      if (before === undefined) return undefined;
      const { visit: next, facts } = afterEvent(before, event, now());
      for (const fact of facts) write(fact, next);
      firstVisit.save(next);
      return next;
    },
    [dailyTalk, firstVisit, learner, now, texts],
  );
  return { visit, now, send };

  function write(fact: VisitFact, next: FirstVisit): void {
    switch (fact.is) {
      case "line":
        dailyTalk.lineMemory.record(fact.line, fact.result, next.day);
        return;
      case "polite-word":
        choosePolite(fact.voice);
        return;
      case "talk-held":
        diary.tell(bananaInDays(next.day));
        return;
      case "evening-done":
        changeTalk({ dailyTalk, texts, learner }, (record) =>
          afterFirstVisit(record, {
            world: talkWorld(texts, learner, undefined),
            who: "ploy",
            learned: newLinesOf(next),
            met: [...taughtLines, ...heardThere],
          }),
        );
    }
  }
}

const heardThere = ["hello#1", "eaten-already", "yes-please#2", "word-banana", "so-full#2"];

/** Whether somebody is in the middle of their first visit, or has just ended it. */
export function isUnderWay(store: Pick<FirstVisitStore, "read">): boolean {
  return store.read() !== undefined;
}
