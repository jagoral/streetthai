import { syllableAt, type WordLine } from "@streetthai/content";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ClipReading } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { useBallRide, type BallRide } from "../../ride/use-ball-ride.ts";
import type { TalkVoice } from "./talk-voice.ts";

export interface Saying {
  readonly line: WordLine;
  readonly speed: "usual" | "slow";
}

export interface LineVoiceOptions {
  line: WordLine;
  voice: TalkVoice;
  /** What is said as soon as the part opens, one after another. It counts only then. */
  first: readonly Saying[];
  /** While this is true nothing sounds, because the Learner speaks. */
  isHushed: boolean;
  /** Called each time that what was asked for is over, however it ended, so that a talk never waits for a sound. */
  onOver: (end: LineEnd) => void;
}

export interface LineEnd {
  /** The clip did not load or never began. It is false when the sound is off, and when somebody stopped the voice. */
  readonly hasFailed: boolean;
}

export interface LineVoice {
  readonly isPlaying: boolean;
  /** How many syllables have sounded while the line comes for the first time, and afterwards all of them. */
  readonly arrived: number;
  /** Whether the last clip stayed silent. It holds until one comes to its end. */
  readonly hasFailed: boolean;
  readonly ride: BallRide;
  readonly clipTime: () => ClipReading | undefined;
  /** Says something now, instead of what sounds. */
  readonly say: (sayings: readonly Saying[]) => void;
  /** Play of the line: says it at its usual speed, or ends what sounds. */
  readonly toggle: () => void;
  /** Ends what sounds and everything that should follow it. The line then stands there whole. */
  readonly stop: () => void;
}

/** Plays what one part of a talk says, and follows how far the voice is. A part has one line: another one is a new part. */
export function useLineVoice({
  line,
  voice: { audio, clock, isOff, isSlower },
  first,
  isHushed,
  onOver,
}: LineVoiceOptions): LineVoice {
  const [asked, setAsked] = useState<Asked>({ turn: 0, left: isOff ? [] : first });
  const [isComing, setIsComing] = useState(asked.left.length > 0);
  const [hasFailed, setHasFailed] = useState(false);
  const over = useRef<() => void>(undefined);
  const [now] = asked.left;
  const said = now?.line ?? line;
  const isBusy = now !== undefined;

  const end = useCallback(() => {
    setAsked(({ turn }) => ({ turn: turn + 1, left: [] }));
    setIsComing(false);
  }, []);

  const goOn = () => {
    setHasFailed(false);
    setIsComing(false);
    setAsked(({ turn, left }) => ({ turn: turn + 1, left: left.slice(1) }));
  };

  const fail = useCallback(() => {
    setHasFailed(true);
    end();
  }, [end]);

  const { status, clipTime } = useClipPlayback({
    audio,
    url: isOff ? undefined : said.clip?.url,
    autoPlay: isBusy && !isHushed,
    turn: asked.turn,
    playbackRate: isSlower || now?.speed === "slow" ? slowerRate : 1,
    onEnd: goOn,
    onBroken: (reason) => (reason === "failed" ? fail() : end()),
  });
  const isPlaying = status === "playing";
  const isOwnLine = said === line;
  const ride = useBallRide({
    playback: { status: isOwnLine ? status : "idle", clipTime },
    line,
    motion: clock,
  });

  const [syllable, setSyllable] = useState<number>();
  useEffect(() => {
    if (!isPlaying) return;
    const since = clock.now();
    let cancel: (() => void) | undefined;
    const look = () => {
      const time = clipTime();
      if (time !== undefined) setSyllable(syllableAt(said, time)?.index);
      else if (clock.now() - since > longestSilence) {
        fail();
        return;
      }
      cancel = clock.nextFrame(look);
    };
    cancel = clock.nextFrame(look);
    return () => {
      cancel?.();
      setSyllable(undefined);
    };
  }, [clipTime, clock, fail, isPlaying, said, asked.turn]);

  useEffect(() => {
    over.current = () => onOver({ hasFailed });
  }, [hasFailed, onOver]);

  useEffect(() => {
    if (isHushed || isOff) end();
  }, [end, isHushed, isOff]);

  useEffect(() => {
    if (!isBusy) over.current?.();
  }, [isBusy]);

  const say = useCallback(
    (sayings: readonly Saying[]) => {
      setIsComing(false);
      if (!isOff && !isHushed) setAsked(({ turn }) => ({ turn: turn + 1, left: sayings }));
    },
    [isHushed, isOff],
  );

  const toggle = useCallback(() => {
    if (isBusy) end();
    else say([{ line, speed: "usual" }]);
  }, [end, isBusy, line, say]);

  const all = line.syllables.length;
  const arrived = isComing && isOwnLine && isBusy ? (syllable ?? -1) + 1 : all;
  return { isPlaying, arrived, hasFailed, ride, clipTime, say, toggle, stop: end };
}

interface Asked {
  readonly turn: number;
  readonly left: readonly Saying[];
}

const longestSilence = 3000;
