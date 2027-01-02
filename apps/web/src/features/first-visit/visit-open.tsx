import { useNavigate, useRouteContext } from "@tanstack/react-router";
import { use, useCallback, useMemo, useState, useSyncExternalStore, type Ref } from "react";
import { useLearner } from "../learner/use-learner-voice.ts";
import { createLearnerLines } from "../lines/learner-lines.ts";
import type { DailyTalk } from "../talk-page/daily-talk.ts";
import { loadTalkTexts, type LearnerNow } from "../talk-page/talk-world.ts";
import { where } from "../three-places/where.ts";
import { talkChange } from "../today/talk-change.ts";
import { idsOfVisit, visitLines } from "./visit-lines.ts";
import { VisitPage, type VisitPageProps, type VisitStart } from "./visit-page.tsx";
import { knownBefore } from "./known-before.ts";

export interface VisitOpenProps extends Pick<VisitPageProps, "onOpenChange" | "onSoundOffChange"> {
  start: Ref<VisitStart>;
}

/** The first visit of the person who uses this browser. It suspends until the lines are there. */
export function VisitOpen({ onOpenChange, onSoundOffChange, start }: VisitOpenProps) {
  const context = useRouteContext({ from: "__root__" });
  const {
    dailyTalk: open,
    content,
    audio,
    db,
    metDays,
    openStorage,
    places,
    conversationStore,
  } = context;
  const dailyTalk = use(open());
  const navigate = useNavigate();
  const { voice: polite } = useLearner(db);
  const [before] = useState(() =>
    knownBefore({
      taught: createLearnerLines({ openStorage, metDays, places, content }).read().taught,
      memory: dailyTalk.lineMemory.read(),
      conversation: conversationStore,
    }),
  );
  const learner = useMemo<LearnerNow>(
    () => ({
      ...dailyTalk,
      today: dailyTalk.diary.today,
      voice: polite ?? "female",
      saved: [],
      country: undefined,
    }),
    [dailyTalk, polite],
  );
  const [loading] = useState(() =>
    Promise.all([
      content.loadTalkLines(idsOfVisit),
      loadTalkTexts(content, dailyTalk.store.read(), learner),
    ]),
  );
  const [talkLines, texts] = use(loading);
  const lines = useMemo(() => visitLines(talkLines), [talkLines]);
  const leave = useCallback(
    () => void navigate({ to: where.today, replace: true, viewTransition: talkChange }),
    [navigate],
  );
  return (
    <VisitPage
      dailyTalk={dailyTalk}
      texts={texts}
      learner={learner}
      lines={lines}
      audio={audio}
      polite={polite}
      choosePolite={db.learner.choose}
      hasSignal={useSignal(dailyTalk)}
      before={before}
      onStart={db.learner.start}
      onOpenChange={onOpenChange}
      onSoundOffChange={onSoundOffChange}
      onLeave={leave}
      start={start}
    />
  );
}

function useSignal({ signal }: Pick<DailyTalk, "signal">): boolean {
  return useSyncExternalStore(signal.subscribe, signal.isThere, () => true);
}
