import { lineWords, type WordLine } from "@streetthai/content";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { cn } from "../../lib/utils.ts";
import { dotStep, largestDot } from "./bending-dots.tsx";
import { dotCount, dotsFilled } from "./dots-filled.ts";
import { lineOfWords } from "./line-part.ts";
import { speechOf } from "./press-run.ts";
import type { TalkVoice } from "./talk-voice.ts";
import { TalkWords } from "./talk-words.tsx";
import { useLineVoice, type LineEnd } from "./use-line-voice.ts";

/**
 * Where a turn is: `ready` keeps the place free, `speaking` from `began` on, `tooShort` after that event, `quietly`
 * while the Learner can't talk here, and `heard` when the turn is over and the voice says the line.
 */
export type TurnPhase = "ready" | "speaking" | "tooShort" | "quietly" | "heard";

export interface VoiceDotsProps {
  /** The Learner's line of this turn. */
  line: WordLine;
  phase: TurnPhase;
  voice: TalkVoice;
  /** The place of a word that the Learner missed. It stands there already, and the rest of the line is dots. */
  missed?: number | undefined;
  /** Called in `heard` when the voice is over, also when it did not load. */
  onHeard?: (end: LineEnd) => void;
  /** What stands in the free place until the Learner speaks, such as "Just nod". */
  children?: ReactNode;
}

/**
 * What stands under the Learner's line while they say it: dots that fill with the time and hear nobody, and then the
 * line itself, each word as the voice says it. It is as high in every phase, so that no word of the screen moves.
 */
export function VoiceDots({
  line,
  phase,
  voice,
  missed,
  onHeard = ignore,
  children,
}: VoiceDotsProps) {
  return (
    <div
      data-slot="voice-dots"
      data-phase={phase}
      className="grid grid-cols-[minmax(0,1fr)] items-start *:col-start-1 *:row-start-1"
    >
      {missed === undefined ? (
        <div aria-hidden="true" className="invisible">
          <Dots filled={0} />
          <Note phase="speaking" />
        </div>
      ) : (
        <div className="h-42" />
      )}
      {phase === "heard" ? (
        <HeardLine
          key={line.clip?.url ?? line.thai}
          line={line}
          voice={voice}
          isLarge={missed !== undefined}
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
  onHeard: (end: LineEnd) => void;
}

function HeardLine({ line, voice, isLarge, onHeard }: HeardLineProps) {
  const [first] = useState(() => [{ line, speed: "usual" } as const]);
  const { arrived, ride } = useLineVoice({
    line,
    voice,
    first,
    isHushed: false,
    onOver: onHeard,
  });
  const look = isLarge ? { largest: 40, hasMeanings: true } : { largest: 21, least: 16 };
  return <TalkWords line={line} ride={ride} arrived={arrived} dotsFrom={rowMiddle} {...look} />;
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
        {phase !== "speaking" && <Note phase={phase} />}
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
    <div aria-hidden="true" className="flex h-6 items-center" style={{ gap: dotStep - largestDot }}>
      {Array.from({ length: dotCount }, (_, dot) => (
        <span
          key={dot}
          data-slot="voice-dot"
          data-filled={dot < filled}
          className={cn(
            "size-2.5 shrink-0 rounded-full",
            dot < filled ? "bg-foreground" : "bg-input",
          )}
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

/** The word that was missed, where it stands in the line, with the dots of the other words before and after it. */
function MissedWord({ line, place, filled }: MissedWordProps) {
  const words = useMemo(() => lineWords(line), [line]);
  const word = useMemo(
    () => lineOfWords(line, words.slice(place, place + 1)),
    [line, place, words],
  );
  const before = Math.round((place / words.length) * dotCount);
  const dots = (from: number, to: number) => (
    <span aria-hidden="true" className="mt-22 flex min-w-0 items-center gap-2.25 overflow-hidden">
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
    <div className="flex items-start gap-3.5">
      {dots(0, before)}
      <div className="w-min shrink-0">
        <TalkWords line={word} largest={40} hasMeanings />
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
    let cancel: (() => void) | undefined;
    const count = () => {
      setFilled(dotsFilled(clock.now() - since, ms));
      cancel = clock.nextFrame(count);
    };
    count();
    return () => {
      cancel?.();
      setFilled(0);
    };
  }, [clock, ms, phase]);
  return phase === "tooShort" ? 1 : filled;
}

const notes: Readonly<Record<Exclude<TurnPhase, "heard">, string | undefined>> = {
  ready: undefined,
  speaking: "Let go, or tap once more, when you have said it.",
  tooShort: "That was very short. Say the whole sentence.",
  quietly: "Move your lips, or only think it.",
};
/** The middle of the row of dots, in px from its top. */
const rowMiddle = 12;

function ignore(): void {}
