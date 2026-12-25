import type { SpokenLine } from "@streetthai/content";
import { useEffect } from "react";
import type { AudioPlayer } from "./audio-player.ts";

/** Loads the clips that a screen says one after another, so that none waits for the network later. */
export function useClipsAhead(audio: AudioPlayer, lines: readonly SpokenLine[]): void {
  useEffect(() => {
    for (const { clip } of lines) if (clip !== undefined) void audio.load(clip.url);
  }, [audio, lines]);
}
