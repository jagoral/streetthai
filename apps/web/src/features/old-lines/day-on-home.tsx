import type { PhraseSummary } from "@streetthai/content";
import { lazy, useEffect, useRef, useState, type ReactNode } from "react";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";
import { useNextOnHome } from "../home/use-next-on-home.ts";
import type { DayStep } from "../home/day-step.ts";
import { takenUpToday, type AfterTheEnd } from "./after-the-end.ts";
import { daySteps } from "./day-steps.ts";
import { doneDay, endOfDay, type DoneDay } from "./day-done.ts";
import { DayDoneScreen, DayDoneStage } from "./day-done-parts.tsx";
import { MorePhrases } from "./more-phrases.tsx";
import type { DayEnd } from "../met-days/met-days.ts";
import { finishName, nameOfNext } from "./names.ts";
import type { OldPhraseStageProps } from "./old-phrase-stage.tsx";
import { useOldPhrases, type OldPhrasesSource } from "./use-old-phrases.ts";

/** What a day with old phrases changes on Home. */
export interface DayOnHome {
  /** The old phrases that come before the new ones, while some are left. */
  readonly repeats: OldPhrasesLeft | undefined;
  /** What stands there in place of Home: an old phrase on a desktop, or the end of the day. */
  readonly instead: ReactNode;
  /** The program of today, or `undefined` while it is not known. */
  readonly steps: readonly DayStep[] | undefined;
  /** What ends the day, and `onOpen` shows it on a desktop. */
  readonly end: (DayEnd & { readonly onOpen: () => void }) | undefined;
  /** The way to the other old phrases of today, once the day is done and while some are left. */
  readonly more: ReactNode;
  /** Whether the Learner has gone on to new phrases after the end, on a desktop. */
  readonly goesOn: boolean;
}

export interface OldPhrasesLeft {
  readonly phrases: readonly PhraseSummary[];
  /** The place of the next one. */
  readonly at: number;
  /** How many are left. */
  readonly left: number;
}

export interface DayOnHomeProps {
  source: OldPhrasesSource;
  stage: Omit<OldPhraseStageProps, "old" | "content" | "after" | "onEnd" | "steps">;
  /** Keeps what the Learner took up after the end, for the way back to Learn. */
  memory: Pick<StageMemory, "takenUp" | "oldPhrase">;
  /** Whether the Learner has had the first conversation today. */
  hadConversation: boolean;
  children: (day: DayOnHome) => ReactNode;
}

interface AskedDone {
  readonly day: DoneDay | undefined;
}

/**
 * Home with the program of today: its steps, the phrases from earlier days, and the end. It is a part of its own,
 * because Home can be read before it is there.
 */
export function WithOldPhrases({
  source,
  stage,
  memory,
  hadConversation,
  children,
}: DayOnHomeProps) {
  const { metDays } = source;
  const old = useOldPhrases(source, memory);
  const isDesktop = useIsDesktop();
  const { next } = useNextOnHome(source);
  const [takenUp, setTakenUp] = useState(() => takenUpToday(memory, metDays));
  const { phrases, at, left, isAfter } = old;
  const repeats = at === undefined || isAfter ? undefined : { phrases, at, left };
  const moreLeft = at === undefined || !isAfter ? 0 : left;
  const repeatsMore = isDesktop && takenUp === "more" && moreLeft > 0;
  const goesOn = isDesktop && takenUp === "next";
  const end = old.isKnown ? endOfDay({ ...source, places: source.places.read() }) : undefined;
  const askDone = () => doneDay({ ...source, places: source.places.read() });
  /** Asked only when Home opens and when a part of the day ends, so that nothing changes under a sound. */
  const [done, setDone] = useState<AskedDone | undefined>(undefined);
  if (old.isKnown && done === undefined) {
    setDone({ day: repeats === undefined ? askDone() : undefined });
  }
  const day = repeats === undefined && !goesOn ? done?.day : undefined;
  const steps = old.isKnown
    ? daySteps({
        ...source,
        places: source.places.read(),
        hadConversation,
        takesUp: repeatsMore ? "more" : goesOn ? "next" : undefined,
      })
    : undefined;
  const hasBegun = useRef(false);
  const place = `${repeats === undefined} ${repeatsMore} ${goesOn}`;
  useEffect(() => {
    if (!hasBegun.current) return;
    hasBegun.current = false;
    const heading = '[data-slot="day-done"] h2, main:not([data-slot="day-done"]) h1';
    document.querySelector<HTMLElement>(heading)?.focus({ preventScroll: true });
  }, [place, day]);
  const takeUp = (what: AfterTheEnd | undefined) => {
    hasBegun.current = true;
    memory.takenUp = what && { on: metDays.today(), what };
    setTakenUp(what);
  };
  const showEnd = () => {
    old.refresh();
    takeUp(undefined);
    setDone({ day: askDone() });
  };
  const more = moreLeft > 0 && !repeatsMore && (
    <MorePhrases count={moreLeft} {...(isDesktop && { onPress: () => takeUp("more") })} />
  );
  return children({
    repeats,
    steps,
    more,
    goesOn,
    end: end && { ...end, onOpen: showEnd },
    instead:
      isDesktop && (repeats !== undefined || repeatsMore) ? (
        <OldPhraseStage
          {...stage}
          steps={steps ?? []}
          old={old}
          content={source.content}
          after={isAfter ? finishName : nameOfNext(next)}
          onEnd={() => {
            old.leave();
            showEnd();
          }}
        />
      ) : (
        day &&
        (isDesktop ? (
          <DayDoneStage
            ways={stage.ways}
            day={day}
            more={more}
            steps={steps ?? []}
            voice={stage.voice}
            asksVoice={stage.asksVoice}
            onVoiceChange={stage.onVoiceChange}
            onGoOn={() => takeUp("next")}
          />
        ) : (
          <DayDoneScreen
            ways={stage.ways}
            day={day}
            more={more}
            steps={steps ?? []}
            voice={stage.voice}
          />
        ))
      ),
  });
}

/** Only a desktop loads it. Home waits for it as it waits for this part, so that nothing goes away in between. */
const OldPhraseStage = lazy(async () => {
  const { OldPhraseStage: component } = await import("./old-phrase-stage.tsx");
  return { default: component };
});
