import type { SpokenLine } from "@streetthai/content";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { cn } from "../../lib/utils.ts";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { HoldToSay, roundClassName } from "../daily-talk/hold-to-say.tsx";
import { SideButton } from "../daily-talk/side-button.tsx";
import type { TalkClock } from "../daily-talk/talk-clock.ts";
import { TalkIcon } from "../daily-talk/talk-icon.tsx";
import { PlayGlyph } from "../steps/step-player.tsx";
import { daysLinkClassName } from "./days-classes.ts";
import { hearItName } from "./days-words.ts";
import type { DayRun } from "./use-day-run.ts";

export interface DayKeysProps {
  line: SpokenLine;
  run: DayRun;
  /** Somebody who never wants to be asked to speak has "Hear it" in the place of "Speak". */
  neverSpeaks: boolean;
  clock: TalkClock;
  /** Says "hold or tap" under "Speak". */
  hasHint: boolean;
}

/** The three keys of a day. The round one and "Slower" keep their places from the first sound to the last. */
export function DayKeys({ line, run, neverSpeaks, clock, hasHint }: DayKeysProps) {
  const { isOpen, isSounding, turn } = run;
  const isSpeaking = turn === "speaking";
  return (
    <ThreeKeys
      left={
        isSpeaking ? null : isOpen ? (
          <SideButton icon="slower" onPress={run.hearSlower}>
            Slower
          </SideButton>
        ) : (
          <SideButton icon="firstWord" onPress={run.helpOut}>
            First word
          </SideButton>
        )
      }
      right={
        isSpeaking || isSounding || neverSpeaks ? null : (
          <SideButton icon="sound" onPress={run.hear}>
            {isOpen ? hearItName : hearFirstName}
          </SideButton>
        )
      }
    >
      <RoundKey line={line} run={run} neverSpeaks={neverSpeaks} clock={clock} hasHint={hasHint} />
    </ThreeKeys>
  );
}

/** The same keys in one row on a laptop. Space is the round one. */
export function DayKeysOnStage(props: DayKeysProps) {
  const { run, neverSpeaks } = props;
  const { isOpen, isSounding, turn } = run;
  const hasOthers = turn !== "speaking";
  useStageKeys({ " ": isSounding ? run.stop : neverSpeaks ? run.hear : undefined });
  return (
    <div data-slot="stage-keys" className="flex min-h-28 shrink-0 items-center gap-3.5">
      <RoundKey {...props} />
      <KeyHint>Space</KeyHint>
      <div className="flex min-w-0 flex-1 flex-wrap gap-2">
        {hasOthers && (
          <button
            type="button"
            onClick={isOpen ? run.hearSlower : run.helpOut}
            className={pillClassName}
          >
            {isOpen && <TalkIcon name="slower" className="size-5" />}
            {isOpen ? "Slower" : "First word"}
          </button>
        )}
        {hasOthers && !isSounding && !neverSpeaks && (
          <button type="button" onClick={run.hear} className={pillClassName}>
            <PlayGlyph sounds={false} className="size-4" />
            {isOpen ? hearItName : hearFirstName}
          </button>
        )}
      </div>
    </div>
  );
}

/** The large key: "Speak", Stop while the voice says the line, and "Say it again". It keeps the focus while it changes. */
export function RoundKey({ line, run, neverSpeaks, clock, hasHint }: DayKeysProps) {
  const { isOpen, isSounding, turn } = run;
  const place = useRef<HTMLDivElement>(null);
  const hasFocus = useRef(false);
  const key = isSounding ? "stop" : neverSpeaks ? "hear" : "say";

  useLayoutEffect(() => {
    if (hasFocus.current) place.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [key]);

  return (
    <div
      ref={place}
      data-slot="round-key"
      onFocus={() => (hasFocus.current = true)}
      onBlur={({ relatedTarget }) => {
        if (relatedTarget !== null) hasFocus.current = false;
      }}
    >
      {key === "say" && (
        <HoldToSay
          line={line}
          wasTooShort={turn === "tooShort"}
          hasHint={hasHint && !isOpen}
          clock={clock}
          onEvent={run.hearSay}
          {...(isOpen && { label: again })}
        />
      )}
      {key === "stop" && <StopKey onStop={run.stop} />}
      {key === "hear" && (
        <button type="button" onClick={run.hear} className={roundClassName}>
          {hearItName}
        </button>
      )}
    </div>
  );
}

interface StopKeyProps {
  onStop: () => void;
}

/**
 * It takes the place of "Speak" under the finger whose tap ended the turn, so a press that did not begin on it is no
 * press of it.
 */
function StopKey({ onStop }: StopKeyProps) {
  const isOwnPress = useRef(false);
  return (
    <button
      type="button"
      aria-label="Stop"
      onPointerDown={() => (isOwnPress.current = true)}
      onKeyDown={(event) => event.repeat && event.preventDefault()}
      onClick={({ detail }) => {
        if (detail === 0 || isOwnPress.current) onStop();
      }}
      className={roundClassName}
    >
      <PlayGlyph sounds className="size-12" />
    </button>
  );
}

export interface ThreeKeysProps {
  left: ReactNode;
  right: ReactNode;
  children: ReactNode;
}

/** Three keys at the thumb. Where the text is very large they stand in the page and scroll with it. */
export function ThreeKeys({ left, right, children }: ThreeKeysProps) {
  return (
    <div
      data-slot="three-keys"
      onContextMenu={(event) => event.preventDefault()}
      className="grid min-h-43 shrink-0 touch-control grid-cols-[1fr_112px_1fr] items-start justify-items-center px-3 pt-1.5 pb-[max(26px,env(safe-area-inset-bottom,0px))] @max-[17.5rem]:min-h-0"
    >
      <div className="w-full">{left}</div>
      {children}
      <div className="w-full">{right}</div>
    </div>
  );
}

const hearFirstName = "Hear it first";

const pillClassName = cn(daysLinkClassName, "min-h-11 gap-2 rounded-full px-4 py-1 text-ui-note");

const again = (
  <>
    Say it
    <br />
    again
  </>
);
