import { useLayoutEffect, useState, type RefObject } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";
import type { Clip } from "@streetthai/content";
import { browserMotion, type RideMotion } from "../../ride/ride-motion.ts";
import { repeatTimeOf } from "../sounds/sounds-run.ts";

export interface SaidTwice {
  /** Plays the line, leaves time to say it, and plays it again. A press on it while it runs ends it. */
  readonly playback: ClipPlayback;
  readonly isYourTurn: boolean;
}

/** Ends the line of the lesson that runs, also in the silence, where the player does not know of it. */
export type RunningLine = RefObject<(() => void) | undefined>;

interface SaidTwiceOptions {
  readonly running: RunningLine;
  readonly audio: AudioPlayer;
  readonly clip: Clip | undefined;
  readonly playbackRate: number;
  /** Its frames count the time to say the line. */
  readonly motion?: RideMotion | undefined;
}

/** A line that is heard, said by the Learner in the time to repeat, and heard again. */
export function useSaidTwice({
  running,
  audio,
  clip,
  playbackRate,
  motion = browserMotion,
}: SaidTwiceOptions): SaidTwice {
  const [part, setPart] = useState<"idle" | "first" | "your-turn" | "again">("idle");
  const playback = useClipPlayback({
    audio,
    url: clip?.url,
    autoPlay: part === "first" || part === "again",
    turn: part === "again" ? 1 : 0,
    playbackRate,
    onEnd: () => setPart((now) => (now === "first" ? "your-turn" : "idle")),
    onBroken: () => setPart("idle"),
  });
  const { status, stop, prepare } = playback;
  const silence = repeatTimeOf(clip?.timing?.length ?? 2, playbackRate);

  useLayoutEffect(() => {
    if (part !== "your-turn") return undefined;
    let cancel = motion.nextFrame((start) => {
      const wait = (time: number) => {
        if (time - start >= silence) setPart("again");
        else cancel = motion.nextFrame(wait);
      };
      cancel = motion.nextFrame(wait);
    });
    return () => cancel();
  }, [motion, part, silence]);

  const end = () => {
    setPart("idle");
    stop();
  };

  return {
    isYourTurn: part === "your-turn",
    playback: {
      ...playback,
      status: status === "failed" ? "failed" : part === "idle" ? "idle" : "playing",
      stop: end,
      toggle: () => {
        running.current?.();
        running.current = undefined;
        if (part !== "idle") return;
        running.current = end;
        prepare();
        setPart("first");
      },
    },
  };
}
