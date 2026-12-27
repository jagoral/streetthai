import { syllableAt } from "@streetthai/content";
import { useEffect, useState } from "react";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { cn } from "../../lib/utils.ts";
import { PlayGlyph } from "../steps/step-player.tsx";
import { gapWord, labelBefore, ownWord, sceneOf } from "./conversation-copy.ts";
import type { ConversationRun } from "./conversation-run.ts";
import { gapAt, spelled, stopsAtGap, type ConversationStep } from "./conversation-steps.ts";
import { WrittenWord } from "./written-word.tsx";

export interface SmallLineProps {
  run: ConversationRun;
  before: ConversationStep | undefined;
  /** The name under which each word glides here from the large line. */
  names: readonly string[];
  isWide: boolean;
  isLow: boolean;
  clipTime: ClipPlayback["clipTime"];
  motion: RideMotion;
  onSay: () => void;
}

/** The line that was said before, small and grey on the side of its speaker. The whole of it plays it again. */
export function SmallLine({
  run,
  before,
  names,
  isWide,
  isLow,
  clipTime,
  motion,
  onSay,
}: SmallLineProps) {
  const height = isWide && !isLow ? "min-h-21" : "min-h-16.5";
  const isPlaying = run.saying?.what === "before";
  const sounding = useSoundingWord(isPlaying ? before : undefined, { clipTime, motion });
  if (before === undefined) {
    const scene = sceneOf(run.place);
    return (
      <div
        data-leaves=""
        className={cn("relative z-2 flex shrink-0 flex-col justify-center gap-px", height)}
      >
        {scene !== undefined && (
          <>
            <p className={cn("text-muted-foreground", isWide ? "text-ui-md" : "text-ui-sm")}>
              {scene.place}
            </p>
            <p className={isWide ? "text-ui-lead-lg" : "text-ui-lead"}>{scene.text}</p>
          </>
        )}
      </div>
    );
  }
  const label = labelBefore(run, before);
  const gap = gapAt(before.key, run.choices);
  return (
    <button
      type="button"
      data-leaves=""
      data-small=""
      aria-label={`${isPlaying ? "Stop" : "Play again"}. ${label}`}
      onClick={onSay}
      className={cn(
        "relative z-2 flex max-w-full shrink-0 touch-control flex-col justify-center gap-px",
        height,
        before.speaker === "you"
          ? "items-end self-end text-right"
          : "items-start self-start text-left",
      )}
    >
      <span
        data-glide={`label-${before.key}`}
        data-enters=""
        className={cn(
          "block max-w-full wrap-anywhere text-muted-foreground",
          isWide ? "text-ui-md" : "text-ui-sm",
        )}
      >
        {label}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "flex max-w-full flex-wrap items-center font-sound font-semibold text-muted-foreground",
          isWide ? "gap-x-2.75 text-[1.625rem] leading-9" : "gap-x-2 text-[19px] leading-6.5",
          before.speaker === "you" && "justify-end",
        )}
      >
        {before.words.map(({ syllables }, index) => {
          const isOwn = index === gap && (!isPlaying || stopsAtGap(before.key, run.choices));
          const written = ownWord(before.key, run.choices);
          const isEmpty = isOwn && written === "";
          return (
            <span
              key={index}
              data-glide={
                isEmpty
                  ? `gap-${before.key}`
                  : `${names[index] ?? index}${isOwn ? `-${gapWord(before.key, run.choices)}` : ""}-letters`
              }
              className={cn(
                "block max-w-full wrap-anywhere transition-colors duration-160",
                index === sounding && "text-foreground",
              )}
            >
              {isOwn ? (
                <WrittenWord>{isEmpty ? "…" : written}</WrittenWord>
              ) : (
                syllables.map(({ tone }, at) => (
                  <span key={at} data-tone={tone}>
                    {at > 0 && "-"}
                    {spelled(syllables.slice(at, at + 1))}
                  </span>
                ))
              )}
            </span>
          );
        })}
        <span data-glide={`play-${before.key}`} data-enters="" className="ml-0.5 block shrink-0">
          <PlayGlyph sounds={isPlaying} className="size-3.5" />
        </span>
      </span>
    </button>
  );
}

/** The word of a line that sounds at this moment, by its place. */
function useSoundingWord(
  step: ConversationStep | undefined,
  { clipTime, motion }: Pick<SmallLineProps, "clipTime" | "motion">,
): number | undefined {
  const [word, setWord] = useState<number | undefined>(undefined);
  useEffect(() => {
    if (step === undefined) return;
    const owners = step.words.flatMap(({ syllables }, at) => syllables.map(() => at));
    const look = () => {
      const time = clipTime();
      const at = time && syllableAt(step.line, time)?.index;
      setWord(at === undefined ? undefined : owners[at]);
      cancel = motion.nextFrame(look);
    };
    let cancel = motion.nextFrame(look);
    return () => {
      cancel();
      setWord(undefined);
    };
  }, [clipTime, motion, step]);
  return word;
}
