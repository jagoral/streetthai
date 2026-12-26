import type { PhraseCard, SpokenLine, Voice } from "@streetthai/content";
import { useEffect } from "react";
import type { AudioPlayer } from "./audio-player.ts";

/** Loads the clips that a screen says one after another, so that none waits for the network later. */
export function useClipsAhead(audio: AudioPlayer, lines: readonly SpokenLine[]): void {
  useEffect(() => {
    for (const { clip } of lines) if (clip !== undefined) void audio.load(clip.url);
  }, [audio, lines]);
}

/**
 * Loads what they may say back to a phrase, so that a tap on a reply sounds at once. The learner's own line
 * comes first: on a slow line, all of them together would make its Play wait.
 */
export function useRepliesAhead(audio: AudioPlayer, card: PhraseCard, voices: Voices): void {
  const { lines, replyVariants } = card;
  const { voice, replyVoice } = voices;
  useEffect(() => {
    const own = lines[voice].clip;
    let isGone = false;
    const loadReplies = () => {
      if (isGone) return;
      for (const reply of replyVariants) {
        const { clip } = reply.lines[replyVoice];
        if (clip !== undefined) void audio.load(clip.url);
      }
    };
    void (own === undefined ? Promise.resolve() : audio.load(own.url)).then(loadReplies);
    return () => {
      isGone = true;
    };
  }, [audio, lines, replyVariants, voice, replyVoice]);
}

interface Voices {
  readonly voice: Voice;
  readonly replyVoice: Voice;
}
