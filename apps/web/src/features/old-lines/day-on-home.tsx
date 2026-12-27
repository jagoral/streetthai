import { Suspense, lazy, useEffect, useRef, type ReactNode } from "react";
import { useIsDesktop } from "../../stage/stage-window.ts";
import { useNextOnHome } from "../home/use-next-on-home.ts";
import { endOfDay, type EndOfDay } from "./end-of-day.ts";
import { nameOfNext } from "./names.ts";
import type { OldPhraseStageProps } from "./old-phrase-stage.tsx";
import { useOldPhrases, type OldPhrasesSource } from "./use-old-phrases.ts";

/** What a day with old phrases changes on Home. */
export interface DayOnHome {
  /** How many old phrases are left before the new ones. */
  readonly left: number;
  /** The old phrase that stands on Home of a desktop. */
  readonly stage: ReactNode;
  /** What ends the day, and `onOpen` shows it on a desktop. */
  readonly end: (EndOfDay & { readonly onOpen: () => void }) | undefined;
}

export interface DayOnHomeProps {
  source: OldPhrasesSource;
  stage: Omit<OldPhraseStageProps, "old" | "content" | "after" | "onEnd">;
  children: (day: DayOnHome) => ReactNode;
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
  const end = old.isKnown ? endOfDay({ ...source, places: source.places.read() }) : undefined;
  const hasBegun = useRef(false);
  useEffect(() => {
    if (left > 0 || !hasBegun.current) return;
    hasBegun.current = false;
    document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true });
  }, [left]);
  return children({
    left,
    end: end && { ...end, onOpen: old.refresh },
    stage: left > 0 && isDesktop && (
      <Suspense fallback={<main aria-busy="true" className="h-dvh bg-background" />}>
        <OldPhraseStage
          {...stage}
          old={old}
          content={source.content}
          after={nameOfNext(next)}
          onEnd={() => {
            hasBegun.current = true;
            old.leave();
            old.close();
          }}
        />
      </Suspense>
    ),
  });
}

/** Only a desktop loads it. */
const OldPhraseStage = lazy(async () => {
  const { OldPhraseStage: component } = await import("./old-phrase-stage.tsx");
  return { default: component };
});
