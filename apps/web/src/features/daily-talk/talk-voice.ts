import { useEffect, useMemo } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";
import { browserClock, type TalkClock } from "./talk-clock.ts";
import type { TalkSwitches } from "./talk-switches.ts";

/** How people are heard in a talk. A page makes one with `useTalkVoice` and gives it to each part that speaks. */
export interface TalkVoice {
  readonly audio: AudioPlayer;
  readonly clock: TalkClock;
  /** Nobody is heard. A part then shows its words at once, and its line counts as over. */
  readonly isOff: boolean;
  readonly isSlower: boolean;
  /** What people say stands in writing. It always does while `isOff`. */
  readonly isWritten: boolean;
  /** Called with `true` when somebody begins to speak and with `false` when they are over, always in pairs. */
  readonly onSound?: ((isSounding: boolean) => void) | undefined;
}

/** Follows the switches of the sheet "Sound". */
export function useTalkVoice(
  audio: AudioPlayer,
  switches: TalkSwitches,
  clock: TalkClock = browserClock,
  onSound?: TalkVoice["onSound"],
): TalkVoice {
  const isOff = useDeviceSwitch(switches.soundOff);
  const isSlower = useDeviceSwitch(switches.slowVoices);
  const isWritten = useDeviceSwitch(switches.writeVoices) || isOff;
  return useMemo(
    () => ({ audio, clock, isOff, isSlower, isWritten, onSound }),
    [audio, clock, isOff, isSlower, isWritten, onSound],
  );
}

/** For each hook that plays something: tells the page while it sounds. */
export function useTellsSound({ onSound }: Pick<TalkVoice, "onSound">, isSounding: boolean): void {
  useEffect(() => {
    if (!isSounding || onSound === undefined) return;
    onSound(true);
    return () => onSound(false);
  }, [isSounding, onSound]);
}
