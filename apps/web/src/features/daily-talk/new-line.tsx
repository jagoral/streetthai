import type { LineWord, WordLine } from "@streetthai/content";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { WordRow } from "./fit-words.ts";
import { NoSound } from "./no-sound.tsx";
import { QuietButton } from "./quiet-button.tsx";
import { GroundText } from "./talk-screen.tsx";
import type { TalkVoice } from "./talk-voice.ts";
import { TalkWords } from "./talk-words.tsx";
import { useLineVoice, type LineEnd, type Saying } from "./use-line-voice.ts";
import { useSpokenParts } from "./use-spoken-parts.ts";

export type NewLineEvent =
  /** The voice has said what it had to say, or could not. */
  | ({ readonly type: "heard" } & LineEnd)
  /** "Change" beside a line that the Learner chose. */
  | { readonly type: "change" };

export interface NewLineProps {
  line: WordLine;
  meaning: string;
  /** The sentence before it, such as "Listen first, then tell Ploy:". */
  over: ReactNode;
  voice: TalkVoice;
  /**
   * `grows` is for a new line: the voice says it slowly while each word comes, and then once as people say it. `stands`
   * is for a line that the Learner asked help for: it is all there, and the voice says it once.
   */
  comes: "grows" | "stands";
  /** True while the Learner speaks. The voice then stops at once, and the line stays. */
  isHushed: boolean;
  /** Another number says the whole line once more, slowly, as "Slower" in the foot asks for. */
  slowerTaps?: number;
  /** Where the sense breaks a long line: the places of the words of each row. */
  rows?: readonly WordRow[] | undefined;
  /** Puts "Change" beside it, for a line that the Learner chose. */
  canChange?: boolean;
  onEvent?: (event: NewLineEvent) => void;
}

/**
 * A line of the Learner that stands there while they say it. A tap on a word plays that word. Put a `VoiceDots` under
 * it, which counts the time and says what to do.
 */
export function NewLine(props: NewLineProps) {
  return <OpenLine key={props.line.clip?.url ?? props.line.thai} {...props} />;
}

function OpenLine({
  line,
  meaning,
  over,
  voice,
  comes,
  isHushed,
  slowerTaps = 0,
  rows,
  canChange = false,
  onEvent = ignore,
}: NewLineProps) {
  const [first] = useState<readonly Saying[]>(() => [
    ...(comes === "grows" ? [{ line, speed: "slow" } as const] : []),
    { line, speed: "usual" },
  ]);
  const said = useLineVoice({
    line,
    voice,
    first,
    isHushed,
    onOver: (end) => onEvent({ type: "heard", ...end }),
  });
  const parts = useSpokenParts(voice);
  const { say } = said;
  const { stop } = parts;
  const lastTaps = useRef(slowerTaps);

  useEffect(() => {
    if (lastTaps.current === slowerTaps) return;
    lastTaps.current = slowerTaps;
    stop();
    say([{ line, speed: "slow" }]);
  }, [line, say, slowerTaps, stop]);

  useEffect(() => {
    if (isHushed) stop();
  }, [isHushed, stop]);

  function play({ from, syllables }: LineWord) {
    said.stop();
    parts.say([{ line, from, to: from + syllables.length }]);
  }

  return (
    <>
      <GroundText
        over={over}
        size="line"
        beside={
          canChange && (
            <QuietButton isAnswer onPress={() => onEvent({ type: "change" })} className="shrink-0">
              Change
            </QuietButton>
          )
        }
      >
        {meaning}
      </GroundText>
      <TalkWords
        line={line}
        ride={said.ride}
        largest={46}
        rows={rows}
        hasMeanings
        arrived={comes === "grows" ? said.arrived : line.syllables.length}
        sounding={parts.sounding?.from}
        onWord={play}
      />
      {said.hasFailed && <NoSound />}
    </>
  );
}

function ignore(): void {}
