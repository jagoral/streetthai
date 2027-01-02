import { useRouteContext } from "@tanstack/react-router";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useLearnerSession } from "../../billing/use-entitlement.ts";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";
import { knownBefore } from "../first-visit/known-before.ts";
import { linesOfPloysTalk, withWhatCameAlong } from "../first-visit/visit-run.ts";
import { useLearnerLinesStore } from "../lines/use-learner-lines.tsx";
import type { DailyTalk } from "../talk-page/daily-talk.ts";
import { useLaptop } from "../talk-page/use-media.ts";
import type { FirstNow } from "./first-today.ts";

/** Where the first visit stands, and what somebody brought from before. The visit of an earlier day is forgotten once it is over. */
export function useFirstNow(
  { firstVisit, lineMemory, switches, diary, talksDone }: DailyTalk,
  saved: number,
): FirstNow {
  const { billingApi, conversationStore } = useRouteContext({ from: "__root__" });
  const stored = useSyncExternalStore(firstVisit.subscribe, firstVisit.read, firstVisit.read);
  const { subscribe, read } = useLearnerLinesStore();
  const lines = useSyncExternalStore(subscribe, read, read);
  const neverSpeaks = useDeviceSwitch(switches.neverSpeak);
  const isSignedIn = useLearnerSession(billingApi.session) !== null;
  const onThisDevice = useLaptop() ? "in this browser" : "on this phone";
  const before = useMemo(
    () =>
      knownBefore({
        taught: lines.taught,
        memory: lineMemory.read(),
        conversation: conversationStore,
      }),
    [conversationStore, lineMemory, lines],
  );
  const visit = useMemo(() => stored && withWhatCameAlong(stored, before), [before, stored]);

  useEffect(() => {
    const isOver = visit?.step === "done" && visit.day !== diary.today();
    if (isOver && talksDone.nextEvening() > 1) firstVisit.save(undefined);
  }, [diary, firstVisit, talksDone, visit]);

  const brought = useMemo(() => {
    return {
      hasLearned: visit === undefined ? before.hasLearned : visit.from === "old-app",
      learned: lines.learned.length,
      saved,
      newForPloy: linesOfPloysTalk.filter((line) => !before.knows(line)).length,
    };
  }, [before, lines, saved, visit]);
  return useMemo(
    () => ({ visit, brought, neverSpeaks, isSignedIn, onThisDevice }),
    [brought, isSignedIn, neverSpeaks, onThisDevice, visit],
  );
}
