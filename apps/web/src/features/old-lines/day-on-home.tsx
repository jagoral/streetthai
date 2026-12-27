import { lazy, useEffect, useRef, useState, type ReactNode } from "react";
import { useIsDesktop } from "../../stage/stage-window.ts";
import { forgetListStart } from "../../lib/list-start.ts";
import type { FocusReturn } from "../../lib/focus-return.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { stagePlace } from "../../stage/stage-scroll.ts";
import { useNextOnHome } from "../home/use-next-on-home.ts";
import { phrasesOf } from "../topics/topic-words.ts";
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
  /** What ends the day, and `onOpen` shows it on a desktop. */
  readonly end: (DayEnd & { readonly onOpen: () => void }) | undefined;
}

export interface DayOnHomeProps {
  source: OldPhrasesSource;
  stage: Omit<OldPhraseStageProps, "old" | "content" | "after" | "onEnd">;
  focusReturn: FocusReturn;
  memory: Pick<StageMemory, "backTo" | "lastOpen" | "scrolled">;
  children: (day: DayOnHome) => ReactNode;
}

interface AskedDone {
  readonly day: DoneDay | undefined;
}

/**
 * Home for somebody who has met phrases on an earlier day. It is a part of its own, because nobody needs it on
 * their first day.
 */
export function WithOldPhrases({ source, stage, focusReturn, memory, children }: DayOnHomeProps) {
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
  const hasBegun = useRef(false);
  useEffect(() => {
    if (left > 0 || !hasBegun.current) return;
    hasBegun.current = false;
    const heading = '[data-slot="day-done"] h2, main:not([data-slot="day-done"]) h1';
    document.querySelector<HTMLElement>(heading)?.focus({ preventScroll: true });
  }, [left, day]);
  /** The list of the Topic opens at the Scene of the day, as on the way back from its first phrase. */
  const openScene = ({ topic, scene }: DoneDay) => {
    const [first] = scene.phrases;
    if (first === undefined) return;
    const list = phrasesOf(topic.id);
    memory.lastOpen.set(list, first.id);
    forgetListStart(list);
    if (isDesktop) {
      memory.backTo = list;
      memory.scrolled.delete(stagePlace(list));
    }
    focusReturn.leftFrom(list, first.id);
  };
  const showEnd = () => {
    hasBegun.current = true;
    setDone({ day: askDone() });
  };
  return children({
    left,
    end: end && { ...end, onOpen: end.left > 0 ? old.refresh : showEnd },
    instead:
      left > 0 && isDesktop ? (
        <OldPhraseStage
          {...stage}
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
            voice={stage.voice}
            asksVoice={stage.asksVoice}
            onVoiceChange={stage.onVoiceChange}
            onOpenScene={() => openScene(day)}
            onGoOn={() => {
              hasBegun.current = true;
              setDone({ day: undefined });
            }}
          />
        ) : (
          <DayDoneScreen day={day} voice={stage.voice} onOpenScene={() => openScene(day)} />
        ))
      ),
  });
}

/** Only a desktop loads it. Home waits for it as it waits for this part, so that nothing goes away in between. */
const OldPhraseStage = lazy(async () => {
  const { OldPhraseStage: component } = await import("./old-phrase-stage.tsx");
  return { default: component };
});
