import { useRouteContext } from "@tanstack/react-router";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useLearnerSession } from "../../billing/use-entitlement.ts";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";
import { knownBefore } from "../first-visit/known-before.ts";
import { linesOfPloysTalk } from "../first-visit/visit-run.ts";
import { useLearnerLinesStore } from "../lines/use-learner-lines.tsx";
import type { DailyTalk } from "../talk-page/daily-talk.ts";
import type { FirstNow } from "./first-today.ts";

/** Where the first visit stands, and what somebody brought from before. The visit of an earlier day is forgotten once it is over. */
export function useFirstNow(
  { firstVisit, lineMemory, switches, diary, talksDone }: DailyTalk,
  saved: number,
): FirstNow {
  const { billingApi } = useRouteContext({ from: "__root__" });
  const visit = useSyncExternalStore(firstVisit.subscribe, firstVisit.read, firstVisit.read);
  const { subscribe, read } = useLearnerLinesStore();
  const lines = useSyncExternalStore(subscribe, read, read);
  const neverSpeaks = useDeviceSwitch(switches.neverSpeak);
  const isSignedIn = useLearnerSession(billingApi.session) !== null;

  useEffect(() => {
    const isOver = visit?.step === "done" && visit.day !== diary.today();
    if (isOver && talksDone.nextEvening() > 1) firstVisit.save(undefined);
  }, [diary, firstVisit, talksDone, visit]);

  const brought = useMemo(() => {
    const knows = knownBefore(lines.taught, lineMemory.read());
    return {
      hasLearned: visit === undefined ? lines.taught.size > 0 : visit.from === "old-app",
      learned: lines.learned.length,
      saved,
      newForPloy: linesOfPloysTalk.filter((line) => !knows(line)).length,
    };
  }, [lineMemory, lines, saved, visit]);
  return useMemo(
    () => ({ visit, brought, neverSpeaks, isSignedIn }),
    [brought, isSignedIn, neverSpeaks, visit],
  );
}
