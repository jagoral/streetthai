import type { SpokenLine } from "@streetthai/content";
import { useLayoutEffect, useRef } from "react";
import { cn } from "../../lib/utils.ts";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { LargeKey, SaidButton } from "../daily-talk/said-button.tsx";
import type { TalkClock } from "../daily-talk/talk-clock.ts";
import { TalkIcon } from "../daily-talk/talk-icon.tsx";
import { SmallKey, TurnKeys } from "../daily-talk/turn-keys.tsx";
import { PlayGlyph } from "../steps/step-player.tsx";
import { timeToSee } from "../talk-page/use-own-press.ts";
import { daysLinkClassName } from "./days-classes.ts";
import { hearItName } from "./days-words.ts";
import type { DayRun } from "./use-day-run.ts";

export interface DayKeysProps {
  line: SpokenLine;
  run: DayRun;
  /** Somebody who never wants to be asked to speak has "Hear it" in the place of "I said it aloud". */
  neverSpeaks: boolean;
  clock: TalkClock;
}

/** The keys of a day on a phone. The large one and the left one keep their places from the first sound to the last. */
export function DayKeys(props: DayKeysProps) {
  const { run, neverSpeaks } = props;
  const { isOpen } = run;
  return (
    <div
      data-slot="day-keys"
      className="min-h-43 shrink-0 px-6 pt-2 pb-[max(26px,env(safe-area-inset-bottom,0px))] @max-[17.5rem]:min-h-0"
    >
      <TurnKeys
        left={
          isOpen ? (
            <SmallKey icon="slower" onPress={run.hearSlower}>
              Slower
            </SmallKey>
          ) : (
            <SmallKey icon="firstWord" onPress={run.helpOut}>
              First word
            </SmallKey>
          )
        }
        right={
          !isOpen &&
          !neverSpeaks && (
            <SmallKey icon="sound" onPress={run.hear}>
              {hearFirstName}
            </SmallKey>
          )
        }
      >
        <DayLargeKey {...props} />
      </TurnKeys>
    </div>
  );
}

/** The same keys in one row on a laptop. Space and Enter tap the large one. */
export function DayKeysOnStage(props: DayKeysProps) {
  const { run, neverSpeaks } = props;
  const { isOpen } = run;
  return (
    <div data-slot="stage-keys" className="flex min-h-28 shrink-0 items-center gap-3.5">
      <div className="w-56 shrink-0">
        <DayLargeKey {...props} />
      </div>
      <KeyHint>Space</KeyHint>
      <div className="flex min-w-0 flex-1 flex-wrap gap-2">
        <button
          type="button"
          onClick={isOpen ? run.hearSlower : run.helpOut}
          className={pillClassName}
        >
          {isOpen && <TalkIcon name="slower" className="size-5" />}
          {isOpen ? "Slower" : "First word"}
        </button>
        {!isOpen && !neverSpeaks && (
          <button type="button" onClick={run.hear} className={pillClassName}>
            <PlayGlyph sounds={false} className="size-4" />
            {hearFirstName}
          </button>
        )}
      </div>
    </div>
  );
}

/** "I said it aloud", Stop while the voice says the line, and then "Hear it again". It keeps the focus while it changes. */
function DayLargeKey({ line, run, neverSpeaks, clock }: DayKeysProps) {
  const { isOpen, isSounding } = run;
  const place = useRef<HTMLDivElement>(null);
  const hasFocus = useRef(false);
  const key = isSounding ? "stop" : isOpen ? "again" : neverSpeaks ? "hear" : "say";

  useLayoutEffect(() => {
    if (hasFocus.current) place.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [key]);

  return (
    <div
      ref={place}
      data-slot="day-large-key"
      onFocus={() => (hasFocus.current = true)}
      onBlur={({ relatedTarget }) => {
        if (relatedTarget !== null) hasFocus.current = false;
      }}
    >
      {key === "say" && <SaidButton line={line} clock={clock} onEvent={run.hearSay} />}
      {key === "stop" && <StopKey clock={clock} onStop={run.stop} />}
      {(key === "hear" || key === "again") && (
        <LargeKey onPress={run.hear}>{key === "hear" ? hearItName : hearAgainName}</LargeKey>
      )}
    </div>
  );
}

interface StopKeyProps {
  clock: TalkClock;
  onStop: () => void;
}

/** It comes under the finger that has just tapped "I said it aloud", so the second tap of a fast pair doesn't stop the voice. */
function StopKey({ clock, onStop }: StopKeyProps) {
  const cameAt = useRef(0);
  useLayoutEffect(() => {
    cameAt.current = clock.now();
  }, [clock]);
  return (
    <LargeKey onPress={() => clock.now() - cameAt.current >= timeToSee && onStop()}>
      <PlayGlyph sounds className="size-6" />
      Stop
    </LargeKey>
  );
}

const hearFirstName = "Hear it first";
const hearAgainName = "Hear it again";

const pillClassName = cn(daysLinkClassName, "min-h-11 gap-2 rounded-full px-4 py-1 text-ui-note");
