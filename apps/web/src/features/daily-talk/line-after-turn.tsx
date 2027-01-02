import { lineWords, type WordLine } from "@streetthai/content";
import { lineWidth } from "@streetthai/ui";
import { useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from "react";
import { useActsAlong, type Acting } from "../acts/use-acting.ts";
import { lineOfWords, nameOf } from "./line-part.ts";
import type { TalkVoice } from "./talk-voice.ts";
import { TalkWords } from "./talk-words.tsx";
import { useLineVoice, type LineEnd } from "./use-line-voice.ts";

/**
 * Where a turn is: `ready` keeps the place free, and `quietly` is for "I can't talk here". In `heard` the turn is over
 * and the voice says the line here, before the talk goes on by itself. A line that needs its tones has a `SaidPage`
 * instead.
 */
export type TurnPhase = "ready" | "quietly" | "heard";

export interface LineAfterTurnProps {
  line: WordLine;
  phase: TurnPhase;
  voice: TalkVoice;
  /** The place of a word that the Learner missed. It stands there already, without the rest of the line. */
  missed?: number | undefined;
  /** The picture in which the words of the line act while the voice says them in `heard`. */
  acting?: Acting | undefined;
  /** Called in `heard` with each syllable that the voice says, and with nothing when it is over. */
  onSyllable?: (syllable: number | undefined) => void;
  /** Called in `heard` when the voice is over, also when it did not load. */
  onHeard?: (end: LineEnd) => void;
  /** What stands in the free place until the turn is over, such as "Just nod". */
  children?: ReactNode;
}

/**
 * The place under the Learner's line where the voice says it after them, each word as it sounds. It is as high in every
 * phase, so that no word of the screen moves. It comes into sight by itself when the page has to scroll.
 */
export function LineAfterTurn({
  line,
  phase,
  voice,
  missed,
  acting,
  onSyllable = ignore,
  onHeard = ignore,
  children,
}: LineAfterTurnProps) {
  const place = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (phase === "heard") {
      place.current?.scrollIntoView({ block: "nearest" });
    }
  }, [phase]);

  return (
    <div
      ref={place}
      data-slot="line-after-turn"
      data-phase={phase}
      className="grid grid-cols-[minmax(0,1fr)] items-start *:col-start-1 *:row-start-1"
    >
      <div aria-hidden="true" className="invisible">
        {missed === undefined ? (
          <div className="h-6" />
        ) : (
          <div className="min-h-42">
            <MissedWord line={line} place={missed} />
          </div>
        )}
        <p className="pt-1.5 text-ui-lead">
          A line
          <br />
          and a line
        </p>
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
          {missed !== undefined && <MissedWord line={line} place={missed} />}
          {missed !== undefined &&
            lineWords(line)
              .slice(missed, missed + 1)
              .map((word) => (
                <p key={word.from} className="sr-only">
                  {nameOf(word, word.meaning)}
                </p>
              ))}
          {phase === "quietly" && (
            <p className="max-w-72 pt-1.5 pb-2.5 text-ui-note text-balance text-muted-foreground">
              Move your lips, or only think it.
            </p>
          )}
          {children}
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
    <div>
      <p className="text-ui-note text-muted-foreground">The voice says:</p>
      <TalkWords line={line} ride={ride} arrived={arrived} {...look} />
    </div>
  );
}

interface MissedWordProps {
  line: WordLine;
  place: number;
}

function MissedWord({ line, place }: MissedWordProps) {
  const words = useMemo(() => lineWords(line), [line]);
  const word = useMemo(
    () => lineOfWords(line, words.slice(place, place + 1)),
    [line, place, words],
  );
  const largest = Math.min(40, Math.floor(widestWordInPx / lineWidth(word.syllables)));
  return (
    <div aria-hidden="true" className="w-max">
      <TalkWords line={word} largest={largest} hasMeanings isAsWideAsItself />
    </div>
  );
}

const widestWordInPx = 270;

function ignore(): void {}
