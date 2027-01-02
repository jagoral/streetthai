import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import type { SpokenLine } from "@streetthai/content";
import { useCallback, useEffect, useRef, useState } from "react";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { useBallRide, type BallRide } from "../../ride/use-ball-ride.ts";
import { eachFrame } from "../daily-talk/talk-clock.ts";
import type { TalkVoice } from "../daily-talk/talk-voice.ts";
import type { DaysPhone } from "./days-phone.ts";

export interface MonthRunOptions {
  /** The line of each day, from the first day to the last. They stay the same while the month plays. */
  lines: readonly SpokenLine[];
  voice: TalkVoice;
  canPlay: DaysPhone["canPlay"];
  /** The last day is over. */
  onEnd: () => void;
}

export interface MonthRun {
  /** The day that shows, or `undefined` while none could play yet. */
  readonly at: number | undefined;
  /** It goes on by itself. It is false after Stop, and when something else began to sound. */
  readonly isRunning: boolean;
  /** None of the days can sound now. */
  readonly isSilent: boolean;
  readonly ride: BallRide;
  readonly earlier: () => void;
  readonly later: () => void;
  /** Stop, or the same day once more and on from there. */
  readonly toggle: () => void;
}

/**
 * Plays the days of a month hands free, with a silence after each one. A day whose recording cannot sound now is not in
 * it, so nobody waits for a silent picture.
 */
export function useMonthRun({ lines, voice, canPlay, onEnd }: MonthRunOptions): MonthRun {
  const { audio, clock, isSlower } = voice;
  const [step, setStep] = useState<Step>({ is: "looking", from: 0, by: 1, turn: 0 });
  const [at, setAt] = useState<number>();
  const line = lines[at ?? 0] ?? silence;
  const over = useRef(onEnd);

  useEffect(() => {
    over.current = onEnd;
  }, [onEnd]);

  const look = useCallback((from: number, by: 1 | -1 = 1) => {
    setStep(({ turn }) => ({ is: "looking", from, by, turn: turn + 1 }));
  }, []);

  useEffect(() => {
    if (step.is !== "looking") return;
    let isWanted = true;
    void findDay(lines, step, canPlay).then((found) => {
      if (!isWanted) return;
      if (found !== undefined) {
        setAt(found);
        setStep({ ...step, is: "playing" });
      } else if (at === undefined) {
        audio.stop();
        setStep({ ...step, is: "silent" });
      } else if (step.by === -1) setStep({ ...step, is: "playing" });
      else over.current();
    });
    return () => {
      isWanted = false;
    };
  }, [at, audio, canPlay, lines, step]);

  const {
    status,
    clipTime,
    stop: stopClip,
  } = useClipPlayback({
    audio,
    url: at === undefined ? undefined : line.clip?.url,
    autoPlay: step.is === "playing",
    turn: step.turn,
    playbackRate: isSlower ? slowerRate : 1,
    onEnd: () => setStep((last) => ({ ...last, is: "resting" })),
    onBroken: (reason) => {
      if (reason === "failed") look((at ?? 0) + 1);
      else setStep((last) => ({ ...last, is: "stopped" }));
    },
  });
  const ride = useBallRide({
    playback: { status, clipTime },
    line,
    motion: clock,
    turn: step.turn,
  });

  useEffect(() => {
    if (step.is !== "resting") return;
    const since = clock.now();
    const end = eachFrame(clock, () => {
      if (clock.now() - since < silenceBetween) return;
      end();
      look((at ?? 0) + 1);
    });
    return end;
  }, [at, clock, look, step]);

  useLoadedAhead(audio, lines, at);

  return {
    at,
    isRunning: step.is !== "stopped" && step.is !== "silent",
    isSilent: step.is === "silent",
    ride,
    earlier: () => look(Math.max(0, (at ?? 0) - 1), -1),
    later: () => look((at ?? 0) + 1),
    toggle() {
      if (step.is === "stopped") {
        look(at ?? 0);
        return;
      }
      stopClip();
      setStep((last) => ({ ...last, is: "stopped" }));
    },
  };
}

interface Step {
  /** `looking` for the next day that can sound, `playing` it, and `resting` in the silence after it. */
  readonly is: "looking" | "playing" | "resting" | "stopped" | "silent";
  readonly from: number;
  readonly by: 1 | -1;
  readonly turn: number;
}

const silenceBetween = 1200;
const silence: SpokenLine = { syllables: [] };

async function findDay(
  lines: readonly SpokenLine[],
  { from, by }: Step,
  canPlay: DaysPhone["canPlay"],
): Promise<number | undefined> {
  for (let place = from; place >= 0 && place < lines.length; place += by) {
    const url = lines[place]?.clip?.url;
    if (url !== undefined && (await canPlay(url))) return place;
  }
  return undefined;
}

/** The next two recordings wait in memory, so that the silence between two days is as long as it should be. */
function useLoadedAhead(
  audio: AudioPlayer,
  lines: readonly SpokenLine[],
  at: number | undefined,
): void {
  useEffect(() => {
    for (const { clip } of lines.slice((at ?? -1) + 1, (at ?? -1) + 3)) {
      if (clip !== undefined) void audio.load(clip.url);
    }
  }, [at, audio, lines]);
}
