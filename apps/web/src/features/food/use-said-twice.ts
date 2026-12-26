import { useEffect, useState, type RefObject } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";
import type { Clip } from "@streetthai/content";
import { repeatTimeOf } from "../sounds/sounds-run.ts";

export interface SaidTwice {
  /** Plays the line, leaves time to say it, and plays it again. A press on it while it runs ends it. */
  readonly playback: ClipPlayback;
  readonly isYourTurn: boolean;
  /** Starts another line inside the tap that brings it, which the next render gives as `clip`. */
  readonly startWith: (url: string) => void;
}

/** Ends the line of the lesson that runs, also in the silence, where the player does not know of it. */
export type RunningLine = RefObject<(() => void) | undefined>;

interface SaidTwiceOptions {
  readonly running: RunningLine;
  readonly audio: AudioPlayer;
  readonly clip: Clip | undefined;
  readonly playbackRate: number;
  /** Plays the line once as soon as it is there, as after a click that opened its dish. */
  readonly playsAtOnce?: boolean;
}

/** A line that is heard, said by the Learner in the time to repeat, and heard again. */
export function useSaidTwice({
  running,
  audio,
  clip,
  playbackRate,
  playsAtOnce = false,
}: SaidTwiceOptions): SaidTwice {
  const [part, setPart] = useState<"idle" | "first" | "your-turn" | "again">(
    playsAtOnce ? "again" : "idle",
  );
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

  useEffect(() => {
    if (part !== "your-turn") return undefined;
    const timer = setTimeout(() => setPart("again"), silence);
    return () => clearTimeout(timer);
  }, [part, silence]);

  useEffect(() => {
    if (!playsAtOnce) return undefined;
    running.current = () => {
      setPart("idle");
      stop();
    };
    return () => {
      running.current = undefined;
    };
  }, [playsAtOnce, running, stop]);

  const end = () => {
    setPart("idle");
    stop();
  };

  return {
    isYourTurn: part === "your-turn",
    startWith: (url) => {
      running.current?.();
      running.current = end;
      prepare(url);
      setPart("first");
    },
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
