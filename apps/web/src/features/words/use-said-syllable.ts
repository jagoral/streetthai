import type { SpokenLine } from "@streetthai/content";
import { useEffect, useState } from "react";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import { browserMotion, type RideMotion } from "../../ride/ride-motion.ts";

export interface SaidSyllableOptions {
  readonly playback: Pick<ClipPlayback, "status" | "clipTime">;
  /** The line that the clip speaks. */
  readonly line: SpokenLine;
  /** Whether anything shows the syllable. Nothing is measured without it. */
  readonly isOn: boolean;
  readonly motion?: RideMotion | undefined;
}

/**
 * The place of the syllable that a clip says now, or of the last one it said. It is `undefined` before the
 * voice begins, while nothing plays, and for a clip without times.
 */
export function useSaidSyllable({
  playback: { status, clipTime },
  line,
  isOn,
  motion = browserMotion,
}: SaidSyllableOptions): number | undefined {
  const [said, setSaid] = useState<number>();
  const starts = line.clip?.timing?.starts;
  const follows = isOn && status === "playing" && starts !== undefined;

  useEffect(() => {
    if (!follows) return;
    const look = () => {
      const time = clipTime()?.position ?? 0;
      const at = starts.findLastIndex((start) => start <= time);
      setSaid(at === -1 ? undefined : at);
      cancel = motion.nextFrame(look);
    };
    let cancel = motion.nextFrame(look);
    return () => {
      cancel();
      setSaid(undefined);
    };
  }, [clipTime, follows, motion, starts]);

  return follows ? said : undefined;
}
