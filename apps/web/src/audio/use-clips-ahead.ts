import type { PhraseCard, SpokenLine, Voice } from "@streetthai/content";
import { useEffect, useMemo } from "react";
import type { AudioPlayer } from "./audio-player.ts";

/** Loads the clips that a screen says one after another, so that none waits for the network later. */
export function useClipsAhead(audio: AudioPlayer, lines: readonly SpokenLine[]): void {
  useEffect(() => {
    for (const { clip } of lines) if (clip !== undefined) void audio.load(clip.url);
  }, [audio, lines]);
}

/** Loads what they may say back to a phrase, so that a tap on a reply sounds at once. */
export function useRepliesAhead(audio: AudioPlayer, card: PhraseCard, voice: Voice): void {
  const { replyVariants } = card;
  const lines = useMemo(
    () => replyVariants.map((reply) => reply.lines[voice]),
    [replyVariants, voice],
  );
  useClipsAhead(audio, lines);
}
