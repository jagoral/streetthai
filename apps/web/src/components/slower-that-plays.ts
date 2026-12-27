import { flushSync } from "react-dom";
import type { AudioPlayer } from "../audio/audio-player.ts";
import type { SlowerStore } from "../audio/slower-store.ts";

export interface SlowerThatPlaysOptions {
  audio: Pick<AudioPlayer, "clipTime">;
  /** Whether the line of this player sounds. */
  isSounding: boolean;
  /** Plays the line of this player, as a tap on Play does. */
  play: () => void;
}

/**
 * The same setting for a button beside Play. When it goes on while nothing sounds, the line plays slowly at
 * once. While a line sounds it only changes the speed, and when it goes off it plays nothing. The speed is set
 * before the line starts, and the line starts inside the tap, because phones let sound start only there.
 */
export function slowerThatPlays(
  slower: SlowerStore,
  { audio, isSounding, play }: SlowerThatPlaysOptions,
): SlowerStore {
  return {
    ...slower,
    set(on) {
      const isQuiet = !isSounding && audio.clipTime() === undefined;
      flushSync(() => slower.set(on));
      if (on && isQuiet) play();
    },
  };
}
