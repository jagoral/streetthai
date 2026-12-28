import type { DishSentence } from "@streetthai/content";
import { useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";

export interface OrderSoundOptions {
  readonly audio: AudioPlayer;
  /** The order and what follows it. */
  readonly lines: readonly DishSentence[];
  readonly playbackRate: number;
  /** What each line is, so that one in another voice is not a new one. */
  readonly names: readonly string[];
  /** The names of lines that nobody has just brought in, also when they come after the first render. */
  readonly opensWith?: readonly string[];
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

type Part = "all" | "once";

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
}: OrderSoundOptions): OrderSound {
  const urlAt = (at: number) => lines[at]?.clip?.url;
  const [said, setSaid] = useState<Said | undefined>();
  const [known, setKnown] = useState<ReadonlySet<string>>(() => new Set(names));
  const unheard = names.flatMap((name, place) =>
    known.has(name) || opensWith.includes(name) || urlAt(place) === undefined ? [] : place,
  );
  const [last, setLast] = useState(0);
  const [turn, setTurn] = useState(0);
  /** The name of the line that was said last, alone. */
  const [alone, setAlone] = useState<string | undefined>();
  const now = said !== undefined && said.url === urlAt(said.at) ? said : undefined;
  if (said !== undefined && now === undefined) setSaid(undefined);
  const at = now?.at ?? (last < lines.length ? last : 0);
  if (now?.at !== undefined && now.at !== last) setLast(now.at);
  const playback = useClipPlayback({
    audio,
    url: urlAt(at),
    autoPlay: now !== undefined,
    turn,
    playbackRate,
    onEnd: () => {
      const next = now && urlAt(now.at + 1);
      const name = names[at];
      if (now !== undefined && name !== undefined) setKnown((before) => new Set([...before, name]));
      if (now?.part === "all" && next !== undefined)
        setSaid({ at: now.at + 1, part: "all", url: next });
      else setSaid(undefined);
    },
    onBroken: () => setSaid(undefined),
  });

  const stop = () => {
    setSaid(undefined);
    playback.stop();
  };
  const say = (next: number, part: Part, url: string | undefined) => {
    if (url === undefined) return stop();
    setAlone(part === "all" ? undefined : names[next]);
    playback.prepare(url);
    setTurn((before) => before + 1);
    setSaid({ at: next, part, url });
  };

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
      status: now === undefined ? "idle" : playback.status,
      clipTime: playback.clipTime,
    },
    at,
    saysAll: now?.part === "all",
    unheard,
    sayOnce(next) {
      if (now?.at === next && now.part === "once") stop();
      else say(next, "once", urlAt(next));
    },
    repeat() {
      const place = alone === undefined ? -1 : names.indexOf(alone);
      if (place === -1) say(0, "all", urlAt(0));
      else say(place, "once", urlAt(place));
    },
    stop,
    heardAll() {
      setAlone(undefined);
      setKnown((before) => new Set([...before, ...names]));
    },
    rest: () => setLast(0),
  };
}
