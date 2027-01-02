import type { TalkLine } from "@streetthai/content";
import type { ReactNode } from "react";
import { SaidAfterSound } from "../../components/said-after-sound.tsx";
import { cn } from "../../lib/utils.ts";
import type { TalkVoice } from "../daily-talk/talk-voice.ts";
import { VoiceDots } from "../daily-talk/voice-dots.tsx";
import type { DiaryDay } from "../days/diary-entry.ts";
import { AlsoSaid, DaySaid, FirstWord, wordsRead } from "./day-said.tsx";
import type { DayLines } from "./use-day-lines.ts";
import type { DayRun } from "./use-day-run.ts";

export interface DayBodyProps {
  day: DiaryDay;
  line: TalkLine;
  run: DayRun;
  voice: TalkVoice;
  lineOf: DayLines["lineOf"];
  /** Says how the round button works. */
  hasHint: boolean;
  neverSpeaks: boolean;
  /** The largest word, in px. */
  largest: number;
}

/** What stands under the English of a day: first what to do, and once the line was said, the line. */
export function DayBody(props: DayBodyProps) {
  const { day, line, run, voice, lineOf, hasHint, neverSpeaks, largest } = props;
  const { isOpen, firstWord, turn } = run;
  const more = day.more && lineOf(day.more.line);
  return (
    <div className="flex flex-col gap-4.5">
      {isOpen && <DaySaid line={line} run={run} largest={largest} ownWord={day.ownWord} />}
      {firstWord !== undefined && <FirstWord line={line} word={firstWord} largest={largest} />}
      <WhatToDo
        isAway={turn !== "ready"}
        words={
          !isOpen && (
            <>
              <p className="text-ui-lead font-medium text-balance">
                {neverSpeaks
                  ? "Say it in your head, then compare."
                  : "Say it aloud in Thai, then compare."}
              </p>
              {!neverSpeaks && (
                <p className="pt-0.5 text-ui-note text-balance text-muted-foreground">
                  The app can’t hear you.
                  {hasHint && " Hold the button while you speak, or tap, speak, tap."}
                </p>
              )}
            </>
          )
        }
      >
        {(!isOpen || turn !== "ready") && (
          <VoiceDots line={line.spoken} phase={turn} voice={voice} />
        )}
      </WhatToDo>
      {isOpen && day.more !== undefined && more !== undefined && (
        <AlsoSaid
          more={day.more}
          line={more}
          voice={voice}
          isHushed={turn === "speaking"}
          onPlay={run.stop}
        />
      )}
      <SaidAfterSound
        text={isOpen ? wordsRead(day.english, line) : undefined}
        hasSound
        isSounding={run.isSounding}
      />
    </div>
  );
}

interface WhatToDoProps {
  words: ReactNode;
  /** The words keep their place while the dots count, so that nothing moves. */
  isAway: boolean;
  children: ReactNode;
}

function WhatToDo({ words, isAway, children }: WhatToDoProps) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] *:col-start-1 *:row-start-1">
      <div className={cn(isAway && "invisible")}>{words}</div>
      <div>{children}</div>
    </div>
  );
}

export interface OwnWordOnlyProps {
  day: DiaryDay;
}

/** What stands under an answer that no recorded line says. */
export function OwnWordOnly({ day }: OwnWordOnlyProps) {
  return (
    <p className="text-ui-note text-balance text-muted-foreground">
      {day.ownWord === undefined
        ? "No recording says this. It stays here as you told it."
        : `“${day.ownWord}” is your own word, so no voice says it here. You say it.`}
    </p>
  );
}
