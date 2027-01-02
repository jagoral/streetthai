import { useEffect, useRef, useState, type ComponentType } from "react";
import type { SeaWaveProps } from "../acts/sea/sea-wave.tsx";
import type { TalkClock } from "../daily-talk/talk-clock.ts";
import { useAfter } from "../daily-talk/use-after.ts";
import { frameOf, type DayPictureProps } from "./day-picture.tsx";
import type { DayVoice } from "./use-day-run.ts";

export interface WaveAfterVoiceProps extends Pick<
  DayPictureProps,
  "name" | "isTall" | "isBesideKeys"
> {
  heard: DayVoice;
  clock: TalkClock;
}

/**
 * Lies over the picture of a day at the sea. Once the line of the day was heard, one wave comes up to the feet of the
 * tortoise. Every other picture stays still, and so does this one with less motion, or while it is only a strip.
 */
export function WaveAfterVoice({ name, heard, clock, ...look }: WaveAfterVoiceProps) {
  const self = useRef<HTMLSpanElement>(null);
  const [Wave, setWave] = useState<ComponentType<SeaWaveProps>>();
  const [step, setStep] = useState<"waits" | "comes" | "over">("waits");
  const isWanted = name === "days/sea" && !clock.reduced();
  useEffect(() => {
    if (!isWanted) return;
    loadWave().then(
      (loaded) => setWave(() => loaded),
      () => undefined,
    );
  }, [isWanted]);
  const canCome = Wave !== undefined && step === "waits" && heard === "over";
  useAfter(clock, canCome ? pauseAfterVoice : undefined, () => {
    const height = self.current?.parentElement?.clientHeight ?? 0;
    if (height >= lowestPicture) setStep("comes");
  });
  return (
    <>
      <span ref={self} hidden />
      {Wave !== undefined && step === "comes" && (
        <Wave
          {...frameOf(name, look)}
          clock={clock}
          isHushed={heard !== "over"}
          onOver={() => setStep("over")}
          className="pointer-events-none absolute inset-0 size-full rounded-[inherit]"
        />
      )}
    </>
  );
}

const loadWave = async () => (await import("../acts/sea/sea-wave.tsx")).SeaWave;

const pauseAfterVoice = 240;

/** In px. On a lower one nobody sees what the water does. */
const lowestPicture = 120;
