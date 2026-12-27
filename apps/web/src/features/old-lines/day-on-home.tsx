import { lazy, useEffect, useRef, useState, type ReactNode } from "react";
import { useIsDesktop } from "../../stage/stage-window.ts";
import { useNextOnHome } from "../home/use-next-on-home.ts";
import { doneDay, type DoneDay } from "./day-done.ts";
import { DayDoneScreen, DayDoneStage } from "./day-done-parts.tsx";
import { endOfDay } from "./end-of-day.ts";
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
  /** What ends the day, and `onOpen` shows it on a desktop. */
  readonly end: (DayEnd & { readonly onOpen: () => void }) | undefined;
}

export interface DayOnHomeProps {
  source: OldPhrasesSource;
  stage: Omit<OldPhraseStageProps, "old" | "content" | "after" | "onEnd">;
  children: (day: DayOnHome) => ReactNode;
}

interface AskedDone {
  readonly day: DoneDay | undefined;
}

/**
 * Home for somebody who has met phrases on an earlier day. It is a part of its own, because nobody needs it on
 * their first day.
 */
export function WithOldPhrases({ source, stage, children }: DayOnHomeProps) {
  const old = useOldPhrases(source);
  const isDesktop = useIsDesktop();
  const { next } = useNextOnHome(source);
  const left = old.at === undefined ? 0 : old.phrases.length - old.at;
  const end = old.isKnown ? endOfDay(source) : undefined;
  const askDone = () => doneDay({ ...source, places: source.places.read() });
  /** Asked only when Home opens and when the last old phrase goes, so that nothing changes under a sound. */
  const [done, setDone] = useState<AskedDone | undefined>(undefined);
  if (old.isKnown && done === undefined) setDone({ day: left === 0 ? askDone() : undefined });
  const day = left === 0 ? done?.day : undefined;
  const hasBegun = useRef(false);
  useEffect(() => {
    if (left > 0 || !hasBegun.current) return;
    hasBegun.current = false;
    const heading = '[data-slot="day-done"] h2, main:not([data-slot="day-done"]) h1';
    document.querySelector<HTMLElement>(heading)?.focus({ preventScroll: true });
  }, [left, day]);
  return children({
    left,
    end: end && { ...end, onOpen: old.refresh },
    instead:
      left > 0 && isDesktop ? (
        <OldPhraseStage
          {...stage}
          old={old}
          content={source.content}
          after={old.isAfter ? finishName : nameOfNext(next)}
          onEnd={() => {
            hasBegun.current = true;
            old.leave();
            old.close();
            setDone({ day: askDone() });
          }}
        />
      ) : (
        day &&
        (isDesktop ? (
          <DayDoneStage
            day={day}
            voice={stage.voice}
            asksVoice={stage.asksVoice}
            onVoiceChange={stage.onVoiceChange}
            onGoOn={() => {
              hasBegun.current = true;
              setDone({ day: undefined });
            }}
          />
        ) : (
          <DayDoneScreen day={day} voice={stage.voice} />
        ))
      ),
  });
}

/** Only a desktop loads it. Home waits for it as it waits for this part, so that nothing goes away in between. */
const OldPhraseStage = lazy(async () => {
  const { OldPhraseStage: component } = await import("./old-phrase-stage.tsx");
  return { default: component };
});
