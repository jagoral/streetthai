import { lineWords, type WordLine } from "@streetthai/content";
import { useRouteContext } from "@tanstack/react-router";
import { useVoiced } from "../../components/device-marks.tsx";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import { TalkWords } from "../daily-talk/talk-words.tsx";
import { useLitWord } from "../phrases/use-lit-word.ts";
import { wordPart } from "../phrases/word-part.ts";
import { useFitBySentence } from "./fit-by-sentence.ts";

export interface LargeWordsProps {
  line: WordLine;
  /** The ball of a line that plays. A line without one is only there to see. */
  ride?: BallRide | undefined;
  /** The largest word, in px. */
  largest?: number;
  className?: string;
}

/**
 * How the line sounds, over what each word means. A tap on a word plays that word. A second sentence starts a row, if
 * the words allow it.
 */
export function LargeWords({ line, ride, largest = 46, className }: LargeWordsProps) {
  const { audio, meaningsSetting } = useRouteContext({ from: "__root__" });
  const hasMeanings = useDeviceSwitch(meaningsSetting);
  const { lit, light } = useLitWord();
  const voiced = useVoiced();
  const fit = useFitBySentence(line);
  const { clip } = line;
  const canPlayWords =
    ride !== undefined && lineWords(line).every((word) => wordPart(clip, word) !== undefined);
  return (
    <div {...voiced} data-slot="large-words" className={className}>
      <TalkWords
        line={line}
        {...(ride !== undefined && clip !== undefined && { ride })}
        largest={largest}
        fit={fit}
        hasRing
        hasMeanings={hasMeanings}
        sounding={lit}
        onWord={
          canPlayWords
            ? (word) => {
                const part = wordPart(clip, word);
                if (part === undefined || clip === undefined) return;
                light(word.from, part);
                audio.playPart(clip.url, part);
              }
            : undefined
        }
      />
    </div>
  );
}
