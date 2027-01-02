import { syllableAt, type WordLine } from "@streetthai/content";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ClipReading } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { useBallRide, type BallRide } from "../../ride/use-ball-ride.ts";
import { eachFrame } from "./talk-clock.ts";
import { useTellsSound, type TalkVoice } from "./talk-voice.ts";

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
  /** While this is true the first saying is still to come, and no syllable has arrived. */
  isWaiting?: boolean;
  /** Called each time that what was asked for is over, however it ended, so that a talk never waits for a sound. */
  onOver: (end: LineEnd) => void;
  /**
   * Called before `onOver` when something else ended the voice, such as a call, headphones that came out or another
   * sound. Whoever plays several lines by itself goes on with none of them then.
   */
  onInterrupted?: () => void;
}

export interface LineEnd {
  /** The clip did not load, or it stood still. It is false when the sound is off, and when somebody stopped the voice. */
  readonly hasFailed: boolean;
}

export interface LineVoice {
  readonly isPlaying: boolean;
  /** How many syllables have sounded while the line comes for the first time, and afterwards all of them. */
  readonly arrived: number;
  /** The syllable that sounds now, each time that the line is said. */
  readonly syllable: number | undefined;
  /** Whether the last clip stayed silent. It holds until one comes to its end. */
  readonly hasFailed: boolean;
  readonly ride: BallRide;
  readonly clipTime: () => ClipReading | undefined;
  /** Says something now, instead of what sounds. */
  readonly say: (sayings: readonly Saying[]) => void;
  /** Play of the line: says it at its usual speed, or ends what sounds. */
  readonly toggle: () => void;
  /** Ends what sounds and everything that should follow it, at once. The line then stands there whole. */
  readonly stop: () => void;
}

/** Plays what one part of a talk says, and follows how far the voice is. A part has one line: another one is a new part. */
export function useLineVoice({
  line,
  voice: { audio, clock, isOff, isSlower, onSound },
  first,
  isHushed,
  isWaiting = false,
  onOver,
  onInterrupted,
}: LineVoiceOptions): LineVoice {
  const [asked, setAsked] = useState<Asked>({
    turn: 0,
    left: isOff ? [] : first,
    hasFailed: false,
  });
  const [isComing, setIsComing] = useState(asked.left.length > 0);
  const [hasFailed, setHasFailed] = useState(false);
  const [now] = asked.left;
  const said = now?.line ?? line;
  const isBusy = now !== undefined;

  const end = useCallback((endsFailed = false) => {
    setAsked((last) =>
      last.left.length === 0 ? last : { turn: last.turn + 1, left: [], hasFailed: endsFailed },
    );
    setIsComing(false);
  }, []);

  const fail = useCallback(() => {
    setHasFailed(true);
    end(true);
  }, [end]);

  const goOn = () => {
    setHasFailed(false);
    setIsComing(false);
    setAsked(({ turn, left }) => ({ turn: turn + 1, left: left.slice(1), hasFailed: false }));
  };

  const {
    status,
    clipTime,
    stop: stopClip,
  } = useClipPlayback({
    audio,
    url: isOff ? undefined : said.clip?.url,
    autoPlay: isBusy && !isHushed && !isWaiting,
    turn: asked.turn,
    playbackRate: isSlower || now?.speed === "slow" ? slowerRate : 1,
    onEnd: goOn,
    onBroken(reason) {
      if (reason === "failed") return fail();
      onInterrupted?.();
      end();
    },
  });
  const isPlaying = status === "playing";
  useTellsSound({ onSound }, isPlaying);
  const isOwnLine = said === line;
  const ride = useBallRide({
    playback: { status: isOwnLine ? status : "idle", clipTime },
    line,
    motion: clock,
    turn: asked.turn,
  });

  const [syllable, setSyllable] = useState<number>();
  useEffect(() => {
    if (!isPlaying) return;
    let movedAt = clock.now();
    let position: number | undefined;
    const cancel = eachFrame(clock, () => {
      const time = clipTime();
      if (time !== undefined) setSyllable(syllableAt(said, time)?.index);
      if (time?.position !== position) {
        position = time?.position;
        movedAt = clock.now();
      } else if (clock.now() - movedAt > longestSilence) {
        fail();
      }
    });
    return () => {
      cancel();
      setSyllable(undefined);
    };
  }, [clipTime, clock, fail, isPlaying, said, asked.turn]);

  useEffect(() => {
    if (isBusy && !isOff && said.clip === undefined) fail();
  }, [fail, isBusy, isOff, said]);

  useEffect(() => {
    if (isHushed || isOff) end();
  }, [end, isHushed, isOff]);

  const report = useRef(onOver);
  useEffect(() => {
    report.current = onOver;
  }, [onOver]);

  const reported = useRef<number>(undefined);
  useEffect(() => {
    if (isBusy || reported.current === asked.turn) return;
    reported.current = asked.turn;
    report.current({ hasFailed: asked.hasFailed });
  }, [asked, isBusy]);

  const say = useCallback(
    (sayings: readonly Saying[]) => {
      setIsComing(false);
      if (isOff || isHushed) return;
      setAsked(({ turn }) => ({ turn: turn + 1, left: sayings, hasFailed: false }));
    },
    [isHushed, isOff],
  );

  const stop = useCallback(() => {
    stopClip();
    end();
  }, [end, stopClip]);

  const toggle = useCallback(() => {
    if (isBusy) stop();
    else say([{ line, speed: "usual" }]);
  }, [isBusy, line, say, stop]);

  const all = line.syllables.length;
  const arrived = isComing && isOwnLine && isBusy ? (syllable ?? -1) + 1 : all;
  return {
    isPlaying,
    arrived,
    syllable: isOwnLine ? syllable : undefined,
    hasFailed,
    ride,
    clipTime,
    say,
    toggle,
    stop,
  };
}

interface Asked {
  readonly turn: number;
  readonly left: readonly Saying[];
  readonly hasFailed: boolean;
}

const longestSilence = 3000;
