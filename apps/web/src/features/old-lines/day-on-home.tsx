import { lazy, useEffect, useRef, useState, type ReactNode } from "react";
import { useIsDesktop } from "../../stage/stage-window.ts";
import { useNextOnHome } from "../home/use-next-on-home.ts";
import type { DayStep } from "../home/day-step.ts";
import { daySteps } from "./day-steps.ts";
import { doneDay, endOfDay, type DoneDay } from "./day-done.ts";
import { DayDoneScreen, DayDoneStage } from "./day-done-parts.tsx";
import type { DayEnd } from "./met-days.ts";
import { finishName, nameOfNext } from "./names.ts";
import type { OldPhraseStageProps } from "./old-phrase-stage.tsx";
import { useOldPhrases, type OldPhrasesSource } from "./use-old-phrases.ts";

/** What a day with old phrases changes on Home. */
export interface DayOnHome {
  /** How many old phrases are left before the new ones. */
  readonly left: number;
  /** What stands there in place of Home: an old phrase on a desktop, or the end of the day. */
  readonly instead: ReactNode;
  /** The program of today, or `undefined` while it is not known. */
  readonly steps: readonly DayStep[] | undefined;
  /** What ends the day, and `onOpen` shows it on a desktop. */
  readonly end: (DayEnd & { readonly onOpen: () => void }) | undefined;
}

export interface DayOnHomeProps {
  source: OldPhrasesSource;
  stage: Omit<OldPhraseStageProps, "old" | "content" | "after" | "onEnd" | "steps">;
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
export function WithOldPhrases({ source, stage, hadConversation, children }: DayOnHomeProps) {
  const old = useOldPhrases(source);
  const isDesktop = useIsDesktop();
  const { next } = useNextOnHome(source);
  const left = old.at === undefined ? 0 : old.phrases.length - old.at;
  const end = old.isKnown ? endOfDay({ ...source, places: source.places.read() }) : undefined;
  const askDone = () => doneDay({ ...source, places: source.places.read() });
  /** Asked only when Home opens and when the last old phrase goes, so that nothing changes under a sound. */
  const [done, setDone] = useState<AskedDone | undefined>(undefined);
  if (old.isKnown && done === undefined) setDone({ day: left === 0 ? askDone() : undefined });
  const day = left === 0 ? done?.day : undefined;
  const goesOn = isDesktop && left === 0 && done !== undefined && day === undefined;
  const steps = old.isKnown
    ? daySteps({ ...source, places: source.places.read(), hadConversation, goesOn })
    : undefined;
  const hasBegun = useRef(false);
  useEffect(() => {
    if (left > 0 || !hasBegun.current) return;
    hasBegun.current = false;
    const heading = '[data-slot="day-done"] h2, main:not([data-slot="day-done"]) h1';
    document.querySelector<HTMLElement>(heading)?.focus({ preventScroll: true });
  }, [left, day]);
  const showEnd = () => {
    hasBegun.current = true;
    setDone({ day: askDone() });
  };
  return children({
    left,
    steps,
    end: end && { ...end, onOpen: end.left > 0 ? old.refresh : showEnd },
    instead:
      left > 0 && isDesktop ? (
        <OldPhraseStage
          {...stage}
          steps={steps ?? []}
          old={old}
          content={source.content}
          after={old.isAfter ? finishName : nameOfNext(next)}
          onEnd={() => {
            old.leave();
            old.close();
            showEnd();
          }}
        />
      ) : (
        day &&
        (isDesktop ? (
          <DayDoneStage
            day={day}
            steps={steps ?? []}
            voice={stage.voice}
            asksVoice={stage.asksVoice}
            onVoiceChange={stage.onVoiceChange}
            onGoOn={() => {
              hasBegun.current = true;
              setDone({ day: undefined });
            }}
          />
        ) : (
          <DayDoneScreen day={day} steps={steps ?? []} voice={stage.voice} />
        ))
      ),
  });
}

/** Only a desktop loads it. Home waits for it as it waits for this part, so that nothing goes away in between. */
const OldPhraseStage = lazy(async () => {
  const { OldPhraseStage: component } = await import("./old-phrase-stage.tsx");
  return { default: component };
});
