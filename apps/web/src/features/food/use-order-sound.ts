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
  /** What each line is, so that one in another voice is not a new one. */
  readonly names: readonly string[];
  /** The names of lines that nobody has just brought in, also when they come after the first render. */
  readonly opensWith?: readonly string[];
  /** Its frames count the time to say a line. */
  readonly motion?: RideMotion | undefined;
}

/** Everything that the slip of an order says, of which one line sounds at a time. */
export interface OrderSound {
  /** Says the whole order. While anything is said, a press ends it. */
  readonly play: ClipPlayback;
  /** The clip of the line at `at`. */
  readonly clip: Pick<ClipPlayback, "status" | "clipTime">;
  /** The line that is said, or was said last. */
  readonly at: number;
  /** Whether every line is said. */
  readonly saysAll: boolean;
  /** The places of the lines that came in after the page opened and were not heard to the end yet. */
  readonly unheard: readonly number[];
  /** Whether it is silent, so that the Learner can say the line. */
  readonly isYourTurn: boolean;
  /** Says a line, leaves time to say it, and says it again. A second press ends it. */
  readonly practise: (at: number) => void;
  /** Says a line once. A second press ends it. */
  readonly sayOnce: (at: number) => void;
  /** Says again what was said last, a line or the whole order. The whole order when nothing was said yet. */
  readonly repeat: () => void;
  readonly stop: () => void;
  /** Takes every line as heard, after the screen for the vendor said them. */
  readonly heardAll: () => void;
  /** Goes back to the first line, once the ball is home. */
  readonly rest: () => void;
}

type Part = "all" | "once" | "first" | "your-turn" | "again";

/** How something begins to be said. */
type StartPart = Extract<Part, "all" | "once" | "first">;

/** The line that was said last, alone. */
interface SaidAlone {
  readonly name: string;
  readonly part: Exclude<StartPart, "all">;
}

interface Said {
  readonly at: number;
  readonly part: Part;
  readonly url: string;
}

/** One player for all lines of an order, so that a line never speaks into another. */
export function useOrderSound({
  audio,
  lines,
  names,
  opensWith = [],
  playbackRate,
  motion = browserMotion,
}: OrderSoundOptions): OrderSound {
  const urlAt = (at: number) => lines[at]?.clip?.url;
  const [said, setSaid] = useState<Said | undefined>();
  const [known, setKnown] = useState<ReadonlySet<string>>(() => new Set(names));
  const unheard = names.flatMap((name, place) =>
    known.has(name) || opensWith.includes(name) || urlAt(place) === undefined ? [] : place,
  );
  const [last, setLast] = useState(0);
  const [turn, setTurn] = useState(0);
  const [alone, setAlone] = useState<SaidAlone | undefined>();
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
      const name = names[at];
      if (now !== undefined && name !== undefined) setKnown((before) => new Set([...before, name]));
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
  const say = (next: number, part: StartPart, url: string | undefined) => {
    if (url === undefined) return stop();
    const name = names[next];
    setAlone(part === "all" || name === undefined ? undefined : { name, part });
    playback.prepare(url);
    setTurn((before) => before + 1);
    setSaid({ at: next, part, url });
  };

  const sayAlone = (next: number, part: SaidAlone["part"]) =>
    now?.at === next && now.part !== "all" ? stop() : say(next, part, urlAt(next));

  return {
    play: {
      ...playback,
      status: now !== undefined ? "playing" : playback.status === "failed" ? "failed" : "idle",
      stop,
      toggle() {
        if (now !== undefined) stop();
        else say(0, "all", urlAt(0));
      },
    },
    clip: {
      status: isYourTurn || now === undefined ? "idle" : playback.status,
      clipTime: playback.clipTime,
    },
    at,
    saysAll: now?.part === "all",
    unheard,
    isYourTurn,
    practise: (next) => sayAlone(next, "first"),
    sayOnce: (next) => sayAlone(next, "once"),
    repeat() {
      const place = alone === undefined ? -1 : names.indexOf(alone.name);
      if (alone === undefined || place === -1) say(0, "all", urlAt(0));
      else say(place, alone.part, urlAt(place));
    },
    stop,
    heardAll() {
      setAlone(undefined);
      setKnown((before) => new Set([...before, ...names]));
    },
    rest: () => setLast(0),
  };
}
