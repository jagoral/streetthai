import type { PhraseCard, SpokenLine, Voice } from "@streetthai/content";
import { useEffect } from "react";
import { savesData } from "../lib/saves-data.ts";
import type { AudioPlayer } from "./audio-player.ts";

/** Loads the clips that a screen says one after another, so that none waits for the network later. */
export function useClipsAhead(audio: AudioPlayer, lines: readonly SpokenLine[]): void {
  useEffect(() => {
    for (const { clip } of lines) if (clip !== undefined) void audio.load(clip.url);
  }, [audio, lines]);
}

/**
 * Loads what they may say back to a phrase, so that a tap on a reply sounds at once, and then the clips of the
 * phrase that Next phrase leads to, so that it sounds without a signal. The learner's own line comes first, and
 * each step waits for the one before it: on a slow line, all of them together would make Play wait. Nothing of
 * the next phrase loads when the browser asks to save data.
 */
export function useRepliesAhead(
  audio: AudioPlayer,
  card: PhraseCard | undefined,
  { voice, replyVoice }: Voices,
  next?: PhraseCard | undefined,
): void {
  useEffect(() => {
    let isGone = false;
    const load = async (lines: readonly SpokenLine[]) => {
      if (isGone) return;
      await Promise.all(lines.flatMap(({ clip }) => (clip ? [audio.load(clip.url)] : [])));
    };
    const loadPhrase = async ({ lines, replyVariants }: PhraseCard) => {
      await load([lines[voice]]);
      await load(replyVariants.map((reply) => reply.lines[replyVoice]));
    };
    const loadAll = async () => {
      if (card === undefined) return;
      await loadPhrase(card);
      if (next !== undefined && !savesData()) await loadPhrase(next);
    };
    void loadAll();
    return () => {
      isGone = true;
    };
  }, [audio, card, next, voice, replyVoice]);
}

interface Voices {
  readonly voice: Voice;
  readonly replyVoice: Voice;
}
