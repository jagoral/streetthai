import type { WordCard } from "@streetthai/content";
import type { PhraseSize } from "@streetthai/ui";
import type { ReactNode } from "react";
import { useVoiced } from "../../components/device-marks.tsx";
import {
  RidingBall,
  ToneSyllable,
  toneLineStyle,
  type ToneGaps,
} from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { keepFocus } from "../../stage/stage-keys.ts";
import { plainText, type CopyPart, type WordLabel } from "./sound-screens.ts";
import type { SaidWord } from "./use-sounds.ts";
import { vowelHelp } from "./vowel-help.ts";

export interface SoundWordProps {
  word: WordCard;
  said: SaidWord;
  label: WordLabel | undefined;
  size: PhraseSize;
  motion: RideMotion;
  /** Whether the ring rests at the start of this word. */
  hasRing: boolean;
  onSay: () => void;
  /** How far the label stands under the word. */
  labelTop: number | string;
  labelClassName: string;
  afterClassName: string;
  /** How the help with a new vowel looks, which stands under the label. */
  helpClassName?: string;
  /** How the label and the help stand to the word. */
  textClassName?: string;
  /** What stands right of the label, such as a key. */
  hint?: ReactNode;
  shortcut?: string | undefined;
  className?: string;
}

/** One word of the intro with its line and what it teaches. The whole of it is one button that says it. */
export function SoundWord({
  word,
  said,
  label,
  size,
  motion,
  hasRing,
  onSay,
  labelTop,
  labelClassName,
  afterClassName,
  helpClassName,
  textClassName,
  hint,
  shortcut,
  className,
}: SoundWordProps) {
  const voiced = useVoiced();
  const { line, playback, turn } = said;
  const { syllables } = line;
  const ride = useBallRide({ playback, line, motion, from: "word", turn });
  const shown = hasRing ? ride : { ...ride, ballIsOut: true };
  return (
    <div {...voiced} data-word={word.id} className={cn("relative w-fit", className)}>
      <div
        ref={ride.phrase}
        aria-hidden="true"
        data-slot="sound-word"
        data-ride={ride.phase}
        data-to-repeat={said.isToRepeat}
        className={cn(
          "relative flex w-fit items-start font-sound font-semibold transition-none **:data-tone:transition-none",
          "**:data-[slot=ball]:after:absolute **:data-[slot=ball]:after:inset-0 **:data-[slot=ball]:after:rounded-full **:data-[slot=ball]:after:bg-foreground **:data-[slot=ball]:after:opacity-0",
          "motion-safe:data-[to-repeat=true]:**:data-[slot=ball]:after:animate-your-turn",
        )}
        style={toneLineStyle(size, wordGaps)}
      >
        {syllables.map((syllable, index) => (
          <ToneSyllable
            key={index}
            syllable={syllable}
            joinsPrevious={index > 0}
            size={size}
            gaps={wordGaps}
            ride={shown}
            isFirst={hasRing && index === 0}
          />
        ))}
        <RidingBall ride={ride} size={size} />
      </div>
      {label !== undefined && (
        <div aria-hidden="true" className={textClassName} style={{ marginTop: labelTop }}>
          <p
            data-slot="sound-label"
            className={cn("flex items-baseline whitespace-nowrap", labelClassName)}
          >
            <span>
              {label.before !== undefined && (
                <span className="text-muted-foreground">{label.before} </span>
              )}
              <Copy parts={label.parts} />
            </span>
            {label.after !== undefined && (
              <span className={cn("text-muted-foreground", afterClassName)}>{label.after}</span>
            )}
            {hint}
          </p>
          {label.vowel !== undefined && (
            <p
              data-slot="vowel-help"
              className={cn("text-pretty text-muted-foreground", helpClassName)}
            >
              <span className="mr-1.5 font-sound font-semibold text-foreground">{label.vowel}</span>
              {vowelHelp[label.vowel]}
            </p>
          )}
        </div>
      )}
      <button
        type="button"
        aria-label={spokenWord(word, said, label)}
        aria-keyshortcuts={shortcut}
        data-practice=""
        onMouseDown={keepFocus}
        onClick={onSay}
        className="absolute -inset-x-2 inset-y-0 z-20 rounded-3xl touch-control"
      />
    </div>
  );
}

export interface CopyProps {
  parts: readonly CopyPart[];
}

/** Copy with its Sound Spelling letters, and a line under the letter to listen for. */
export function Copy({ parts }: CopyProps) {
  return parts.map(({ text, look }, index) =>
    look === undefined ? (
      text
    ) : (
      <span
        key={index}
        className={
          look === "sound"
            ? "font-sound"
            : "font-medium text-foreground underline decoration-2 underline-offset-3"
        }
      >
        {text}
      </span>
    ),
  );
}

/** What a screen reader hears: the word, what its screen teaches, and what it means. */
function spokenWord(word: WordCard, { line }: SaidWord, label: WordLabel | undefined): string {
  const spelling = line.syllables.map(({ soundSpelling }) => soundSpelling).join("-");
  const tones = line.syllables.map(({ tone }) => tone).join(", ");
  const meaning =
    label === undefined || label.before !== undefined ? word.meaning : plainText(label.parts);
  const help = label?.vowel && `${label.vowel}: ${vowelHelp[label.vowel]}`;
  return [spelling, label?.spoken, `${tones} tone`, meaning, help]
    .filter((part) => part !== undefined)
    .join(", ");
}

const wordGaps: ToneGaps = { word: 0.42, join: 0.252 };
