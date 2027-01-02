import type { LineWord } from "@streetthai/content";
import { useState } from "react";
import { LinePlay } from "../daily-talk/line-play.tsx";
import { NoSound } from "../daily-talk/no-sound.tsx";
import { TalkWords, type TalkWordsProps } from "../daily-talk/talk-words.tsx";
import { useLineVoice, type LineVoice } from "../daily-talk/use-line-voice.ts";
import { useSpokenParts } from "../daily-talk/use-spoken-parts.ts";
import { wordAlone, type VisitLine } from "./visit-lines.ts";
import { useVisitNow } from "./visit-now.ts";

export interface SaidLineOptions {
  /** Says it as soon as it is there. */
  isSaidFirst?: boolean | undefined;
  /** Says it slowly then. */
  isSlow?: boolean | undefined;
  /** The voice is over, or did not come. */
  onOver?: (() => void) | undefined;
}

/** The voice of one line of the visit. Another line needs another `key`. */
export function useVisitLine(
  { line }: VisitLine,
  { isSaidFirst = false, isSlow = false, onOver }: SaidLineOptions = {},
): LineVoice {
  const { voice, onHeard } = useVisitNow();
  const [first] = useState(() =>
    isSaidFirst ? [{ line, speed: isSlow ? "slow" : "usual" } as const] : [],
  );
  return useLineVoice({
    line,
    voice,
    first,
    isHushed: false,
    onOver() {
      if (isSaidFirst) onHeard();
      onOver?.();
    },
  });
}

export interface WordsThatSoundProps
  extends SaidLineOptions, Pick<TalkWordsProps, "largest" | "least" | "hasMeanings"> {
  said: VisitLine;
  /** Puts Play beside the words. Without it a tap on a word says that word. */
  hasPlay?: boolean;
}

/** A line by sound that says itself. A tap on a word says that word alone. */
export function WordsThatSound({
  said,
  hasPlay = false,
  isSaidFirst,
  isSlow,
  onOver,
  ...look
}: WordsThatSoundProps) {
  const { voice } = useVisitNow();
  const whole = useVisitLine(said, { isSaidFirst, isSlow, onOver });
  const parts = useSpokenParts(voice);
  const { line } = said;
  return (
    <>
      <div className="flex items-center gap-3">
        {hasPlay && !voice.isOff && (
          <LinePlay
            isPlaying={whole.isPlaying}
            onPress={() => {
              parts.stop();
              whole.toggle();
            }}
            surface="card"
          />
        )}
        <div className="min-w-0 flex-1">
          <TalkWords
            line={line}
            ride={whole.ride}
            sounding={parts.sounding?.from}
            onWord={({ from, syllables }) => {
              whole.stop();
              parts.say([{ line, from, to: from + syllables.length }]);
            }}
            {...look}
          />
        </div>
      </div>
      {whole.hasFailed && <NoSound />}
    </>
  );
}

export interface WordToHearProps {
  /** The line whose voice says the word. */
  said: VisitLine;
  word: LineWord;
  /** What it means, in quotation marks. */
  meaning: string;
}

/** One word out of a line, with its voice and its meaning beside it. */
export function WordToHear({ said, word, meaning }: WordToHearProps) {
  const { voice } = useVisitNow();
  const { sounding, say, stop } = useSpokenParts(voice);
  const { from, syllables } = word;
  const play = () =>
    sounding === undefined ? say([{ line: said.line, from, to: from + syllables.length }]) : stop();
  return (
    <div className="flex items-center gap-3">
      {!voice.isOff && (
        <LinePlay isPlaying={sounding !== undefined} onPress={play} surface="ground" />
      )}
      <TalkWords line={wordAlone(said, word)} largest={34} isAsWideAsItself />
      <span className="text-ui-lead">{meaning}</span>
    </div>
  );
}
