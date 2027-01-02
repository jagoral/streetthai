import { lineWords, type WordLine } from "@streetthai/content";
import { lineWidth } from "@streetthai/ui";
import { useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "../../lib/utils.ts";
import { useActsAlong, type Acting } from "../acts/use-acting.ts";
import { dotCount, dotRow, dotsFilled } from "./dots-filled.ts";
import { lineOfWords, nameOf } from "./line-part.ts";
import { speechOf } from "./press-run.ts";
import { eachFrame } from "./talk-clock.ts";
import type { TalkVoice } from "./talk-voice.ts";
import { TalkWords } from "./talk-words.tsx";
import { useLineVoice, type LineEnd } from "./use-line-voice.ts";

/**
 * Where a turn is: `ready` keeps the place free, `speaking` from `began` on, and `tooShort` after that event.
 * `quietly` is for "I can't talk here", and who never wants to speak stays `ready`. In `heard` the turn is over and the
 * voice says the line here, before the talk goes on by itself. A line that needs its tones has a `SaidPage` instead.
 */
export type TurnPhase = "ready" | "speaking" | "tooShort" | "quietly" | "heard";

export interface VoiceDotsProps {
  line: WordLine;
  phase: TurnPhase;
  voice: TalkVoice;
  /** The place of a word that the Learner missed. It stands there already, and the rest of the line is dots. */
  missed?: number | undefined;
  /** The picture in which the words of the line act while the voice says them in `heard`. */
  acting?: Acting | undefined;
  /** Called in `heard` with each syllable that the voice says, and with nothing when it is over. */
  onSyllable?: (syllable: number | undefined) => void;
  /** Called in `heard` when the voice is over, also when it did not load. */
  onHeard?: (end: LineEnd) => void;
  /** What stands in the free place until the Learner speaks, such as "Just nod". */
  children?: ReactNode;
}

/**
 * What stands under the Learner's line while they say it: dots that fill with the time and hear nobody, and then the
 * line itself, each word as the voice says it. It is as high in every phase, so that no word of the screen moves. It
 * comes into sight by itself when the page has to scroll.
 */
export function VoiceDots({
  line,
  phase,
  voice,
  missed,
  acting,
  onSyllable = ignore,
  onHeard = ignore,
  children,
}: VoiceDotsProps) {
  const place = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (phase === "speaking" || phase === "tooShort" || phase === "heard") {
      place.current?.scrollIntoView({ block: "nearest" });
    }
  }, [phase]);

  return (
    <div
      ref={place}
      data-slot="voice-dots"
      data-phase={phase}
      className="grid grid-cols-[minmax(0,1fr)] items-start *:col-start-1 *:row-start-1"
    >
      <div aria-hidden="true" className="invisible">
        {missed === undefined ? (
          <Dots filled={0} />
        ) : (
          <div className="min-h-42">
            <MissedWord line={line} place={missed} filled={0} />
          </div>
        )}
        <Note phase="speaking" />
      </div>
      {phase === "heard" ? (
        <HeardLine
          key={line.clip?.url ?? line.thai}
          line={line}
          voice={voice}
          isLarge={missed !== undefined}
          acting={acting}
          onSyllable={onSyllable}
          onHeard={onHeard}
        />
      ) : (
        <div>
          <CountedTime line={line} phase={phase} voice={voice} missed={missed} />
          {(phase === "ready" || phase === "quietly") && children}
        </div>
      )}
    </div>
  );
}

interface HeardLineProps {
  line: WordLine;
  voice: TalkVoice;
  isLarge: boolean;
  acting: Acting | undefined;
  onSyllable: (syllable: number | undefined) => void;
  onHeard: (end: LineEnd) => void;
}

function HeardLine({ line, voice, isLarge, acting, onSyllable, onHeard }: HeardLineProps) {
  const [first] = useState(() => [{ line, speed: "usual" } as const]);
  const { arrived, ride, syllable } = useLineVoice({
    line,
    voice,
    first,
    isHushed: false,
    onOver(end) {
      along.end();
      onHeard(end);
    },
  });
  const along = useActsAlong({ line, acting, motion: voice.clock, syllable });
  const tell = useEffectEvent(onSyllable);
  useEffect(() => tell(syllable), [syllable]);
  const look = isLarge ? { largest: 40, hasMeanings: true } : { largest: 21, least: 16 };
  return (
    <TalkWords line={line} ride={ride} arrived={arrived} dotsFrom={dotRow.height / 2} {...look} />
  );
}

interface CountedTimeProps {
  line: WordLine;
  phase: Exclude<TurnPhase, "heard">;
  voice: TalkVoice;
  missed: number | undefined;
}

function CountedTime({ line, phase, voice, missed }: CountedTimeProps) {
  const filled = useFilledDots(line, phase, voice);
  if (missed !== undefined) {
    return (
      <>
        <MissedWord line={line} place={missed} filled={filled} />
        {lineWords(line)
          .slice(missed, missed + 1)
          .map((word) => (
            <p key={word.from} className="sr-only">
              {nameOf(word, word.meaning)}
            </p>
          ))}
        <Note phase={phase} />
      </>
    );
  }
  return (
    <>
      {(phase === "speaking" || phase === "tooShort") && <Dots filled={filled} />}
      <Note phase={phase} />
    </>
  );
}

interface NoteProps {
  phase: Exclude<TurnPhase, "heard">;
}

function Note({ phase }: NoteProps) {
  const note = notes[phase];
  if (note === undefined) return null;
  return (
    <p
      role={phase === "tooShort" ? "status" : undefined}
      className={cn(
        "max-w-72 text-balance text-muted-foreground",
        phase === "quietly" ? "pb-2.5 text-ui-note" : "pt-1.5 text-ui-lead",
      )}
    >
      {note}
    </p>
  );
}

interface DotsProps {
  filled: number;
}

function Dots({ filled }: DotsProps) {
  return (
    <div
      aria-hidden="true"
      className="flex max-w-full items-center justify-between"
      style={{
        height: dotRow.height,
        width: dotCount * dotRow.step - (dotRow.step - dotRow.dot),
      }}
    >
      {Array.from({ length: dotCount }, (_, dot) => (
        <span
          key={dot}
          data-slot="voice-dot"
          data-filled={dot < filled}
          style={{ width: dotRow.dot, height: dotRow.dot }}
          className={cn("shrink-0 rounded-full", dot < filled ? "bg-foreground" : "bg-input")}
        />
      ))}
    </div>
  );
}

interface MissedWordProps {
  line: WordLine;
  place: number;
  filled: number;
}

function MissedWord({ line, place, filled }: MissedWordProps) {
  const words = useMemo(() => lineWords(line), [line]);
  const word = useMemo(
    () => lineOfWords(line, words.slice(place, place + 1)),
    [line, place, words],
  );
  const before = Math.round((place / words.length) * dotCount);
  const largest = Math.min(40, Math.floor(widestWordInPx / lineWidth(word.syllables)));
  const dots = (from: number, to: number) => (
    <span className="mt-22 flex min-w-0 items-center gap-2.25 overflow-hidden">
      {Array.from({ length: to - from }, (_, dot) => (
        <span
          key={dot}
          data-slot="voice-dot"
          data-filled={from + dot < filled}
          className={cn(
            "size-1.25 shrink-0 rounded-full",
            from + dot < filled ? "bg-foreground" : "bg-input",
          )}
        />
      ))}
    </span>
  );
  return (
    <div aria-hidden="true" className="flex items-start gap-3.5">
      {dots(0, before)}
      <div className="w-max shrink-0">
        <TalkWords line={word} largest={largest} hasMeanings isAsWideAsItself />
      </div>
      {dots(before, dotCount)}
    </div>
  );
}

function useFilledDots(line: WordLine, phase: TurnPhase, { clock }: TalkVoice): number {
  const [filled, setFilled] = useState(0);
  const { ms } = useMemo(() => speechOf(line), [line]);
  useEffect(() => {
    if (phase !== "speaking") return;
    const since = clock.now();
    const cancel = eachFrame(clock, () => setFilled(dotsFilled(clock.now() - since, ms)));
    return () => {
      cancel();
      setFilled(0);
    };
  }, [clock, ms, phase]);
  return phase === "tooShort" ? 1 : filled;
}

const widestWordInPx = 270;

const notes: Readonly<Record<Exclude<TurnPhase, "heard">, string | undefined>> = {
  ready: undefined,
  speaking: "Let go, or tap once more, when you have said it.",
  tooShort: "That was very short. Say the whole sentence.",
  quietly: "Move your lips, or only think it.",
};

function ignore(): void {}
