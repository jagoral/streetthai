import { lineWords, type LineWord, type TalkLine } from "@streetthai/content";
import { useState } from "react";
import { LinePlay } from "../daily-talk/line-play.tsx";
import { lineOfWords, nameOf } from "../daily-talk/line-part.ts";
import { TalkIcon } from "../daily-talk/talk-icon.tsx";
import type { TalkVoice } from "../daily-talk/talk-voice.ts";
import { TalkWords } from "../daily-talk/talk-words.tsx";
import { useLineVoice } from "../daily-talk/use-line-voice.ts";
import type { SaidLine } from "../days/diary-entry.ts";
import type { DayRun } from "./use-day-run.ts";

export interface DaySaidProps {
  line: TalkLine;
  run: DayRun;
  /** The largest word, in px. */
  largest: number;
  /** A word of the Learner for which the voice leaves a gap. */
  ownWord?: string | undefined;
}

/** The line of a day, once it was said: its words over their tone lines, with the ball, and what is special about it. */
export function DaySaid({ line, run, largest, ownWord }: DaySaidProps) {
  const { ride, hasFailed } = run.voice;
  return (
    <div data-slot="day-said" className="flex flex-col gap-4.5">
      <TalkWords line={line.spoken} ride={ride} largest={largest} hasMeanings />
      {hasFailed && (
        <div role="status" className="flex gap-3 rounded-[22px] bg-muted px-4 py-3.5">
          <TalkIcon name="sound" className="mt-px size-5.5" />
          <p className="min-w-0 flex-1 text-ui-note">
            This sound isn’t on your phone yet. It plays again with a signal. The line stays here.
          </p>
        </div>
      )}
      {ownWord !== undefined && (
        <p className={noteClassName}>
          {`“${ownWord}” is your own word, so the voice leaves a gap there. You say it.`}
        </p>
      )}
      {isShortAnswer(line) && <p className={noteClassName}>{shortAnswerWords}</p>}
    </div>
  );
}

/** What a screen reader says once the voice is over: the English of the day, then each word with its meaning and tones. */
export function wordsRead(english: string, { spoken }: TalkLine): string {
  const words = lineWords(spoken).map((word) => nameOf(word, word.meaning));
  return `${english} ${words.join(". ")}`;
}

/** Whether a line is a single word without a polite word. */
export function isShortAnswer({ spoken }: TalkLine): boolean {
  return lineWords(spoken).length === 1 && spoken.particle === undefined;
}

/** Stands under a single word without a polite word, because a Learner takes that for a mistake. */
export const shortAnswerWords = "A short answer, as friends give it. It needs no polite word.";

export interface FirstWordProps {
  line: TalkLine;
  word: LineWord;
  largest: number;
}

/** The first word as help. What follows it stays hidden, also from a screen reader. */
export function FirstWord({ line, word, largest }: FirstWordProps) {
  const { meaning } = word;
  const [alone] = useState(() => ({ ...lineOfWords(line.spoken, [word]), thai: "" }));
  return (
    <div data-slot="first-word">
      <div aria-hidden="true">
        <TalkWords line={alone} largest={largest} hasMeanings />
      </div>
      <p role="status" className="sr-only">
        {nameOf(word, meaning)}
      </p>
    </div>
  );
}

export interface AlsoSaidProps {
  more: SaidLine;
  line: TalkLine;
  voice: TalkVoice;
  /** True while the Learner speaks, so that this sentence is silent too. */
  isHushed: boolean;
  /** Called before it sounds, so that the line above is over. */
  onPlay: () => void;
}

/** The second sentence of that evening, with a Play of its own. */
export function AlsoSaid({ more, line, voice, isHushed, onPlay }: AlsoSaidProps) {
  const { isPlaying, toggle, ride } = useLineVoice({
    line: line.spoken,
    voice,
    first: nothing,
    isHushed,
    onOver: ignore,
  });
  return (
    <div
      data-slot="also-said"
      role="group"
      aria-label={more.english}
      className="flex items-center gap-3"
    >
      <LinePlay
        isPlaying={isPlaying}
        surface="ground"
        onPress={() => {
          onPlay();
          toggle();
        }}
      />
      <div className="min-w-0 flex-1">
        <p className="pb-1 text-ui-note text-muted-foreground">{`You also said: ${more.english}`}</p>
        <TalkWords line={line.spoken} ride={ride} largest={21} least={16} />
      </div>
    </div>
  );
}

const noteClassName = "text-ui-note text-balance text-muted-foreground";

const nothing = [] as const;

function ignore(): void {}
