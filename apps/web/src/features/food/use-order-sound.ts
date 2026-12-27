import type { DishSentence } from "@streetthai/content";
import { useLayoutEffect, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";
import { browserMotion, type RideMotion } from "../../ride/ride-motion.ts";
import { repeatTimeOf } from "../sounds/sounds-run.ts";

export interface OrderSoundOptions {
  readonly audio: AudioPlayer;
  /** The order and what follows it. */
  readonly lines: readonly DishSentence[];
  readonly playbackRate: number;
  /** Says the order once as soon as it is there, as after a click that opened its dish. */
  readonly playsAtOnce?: boolean;
  /** Its frames count the time to say a line. */
  readonly motion?: RideMotion | undefined;
}

/** Everything that the slip of an order says, of which one line sounds at a time. */
export interface OrderSound {
  /** Says every line once, one after the other. While anything is said, a press ends it. */
  readonly play: ClipPlayback;
  /** The clip of the line at `at`. */
  readonly clip: Pick<ClipPlayback, "status" | "clipTime">;
  /** The line that is said, or was said last. */
  readonly at: number;
  /** Whether every line is said. */
  readonly saysAll: boolean;
  /** Whether it is a line that a press has just brought in. */
  readonly saysNew: boolean;
  /** Whether it is silent, so that the Learner can say the line. */
  readonly isYourTurn: boolean;
  /** Says a line, leaves time to say it, and says it again. A second press ends it. */
  readonly practise: (at: number) => void;
  /** Says a line once that a press brings in with the next render. */
  readonly sayNew: (at: number, line: DishSentence) => void;
  readonly stop: () => void;
  /** Goes back to the first line, once the ball is home. */
  readonly rest: () => void;
}

type Part = "all" | "once" | "first" | "your-turn" | "again";

interface Said {
  readonly at: number;
  readonly part: Part;
  readonly url: string;
}

/** One player for all lines of an order, so that a line never speaks into another. */
export function useOrderSound({
  audio,
  lines,
  playbackRate,
  playsAtOnce = false,
  motion = browserMotion,
}: OrderSoundOptions): OrderSound {
  const urlAt = (at: number) => lines[at]?.clip?.url;
  const [said, setSaid] = useState<Said | undefined>(() => {
    const url = urlAt(0);
    return playsAtOnce && url !== undefined ? { at: 0, part: "once", url } : undefined;
  });
  const [last, setLast] = useState(0);
  const [turn, setTurn] = useState(0);
  const now = said !== undefined && said.url === urlAt(said.at) ? said : undefined;
  if (said !== undefined && now === undefined) setSaid(undefined);
  const at = now?.at ?? (last < lines.length ? last : 0);
  if (now?.at !== undefined && now.at !== last) setLast(now.at);
  const isYourTurn = now?.part === "your-turn";
  const playback = useClipPlayback({
    audio,
    url: urlAt(at),
    autoPlay: now !== undefined && !isYourTurn,
    turn,
    playbackRate,
    onEnd: () => {
      const next = now && urlAt(now.at + 1);
      if (now?.part === "first") setSaid({ ...now, part: "your-turn" });
      else if (now?.part === "all" && next !== undefined)
        setSaid({ at: now.at + 1, part: "all", url: next });
      else setSaid(undefined);
    },
    onBroken: () => setSaid(undefined),
  });
  const silence = repeatTimeOf(lines[at]?.clip?.timing?.length ?? 2, playbackRate);

  useLayoutEffect(() => {
    if (!isYourTurn) return undefined;
    let cancel = motion.nextFrame((start) => {
      const wait = (time: number) => {
        if (time - start >= silence) setSaid((before) => before && { ...before, part: "again" });
        else cancel = motion.nextFrame(wait);
      };
      cancel = motion.nextFrame(wait);
    });
    return () => cancel();
  }, [isYourTurn, motion, silence]);

  const stop = () => {
    setSaid(undefined);
    playback.stop();
  };
  const say = (next: number, part: Part, url: string | undefined) => {
    if (url === undefined) return stop();
    playback.prepare(url);
    setTurn((before) => before + 1);
    setSaid({ at: next, part, url });
  };

  return {
    play: {
      ...playback,
      status: now !== undefined ? "playing" : playback.status === "failed" ? "failed" : "idle",
      stop,
      toggle: () => (now === undefined ? say(0, "all", urlAt(0)) : stop()),
    },
    clip: {
      status: isYourTurn || now === undefined ? "idle" : playback.status,
      clipTime: playback.clipTime,
    },
    at,
    saysAll: now?.part === "all",
    saysNew: now?.part === "once",
    isYourTurn,
    practise: (next) =>
      now?.at === next && now.part !== "all" ? stop() : say(next, "first", urlAt(next)),
    sayNew: (next, line) => say(next, "once", line.clip?.url),
    stop,
    rest: () => setLast(0),
  };
}
