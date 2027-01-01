import type { SpokenLine } from "@streetthai/content";
import { useCallback, useEffect, useRef, useState } from "react";
import type { TalkVoice } from "./talk-voice.ts";

/** Some syllables of a line, such as one word. */
export interface SpokenPart {
  readonly line: SpokenLine;
  /** Its first syllable, and the one after its last. */
  readonly from: number;
  readonly to: number;
}

export interface SpokenParts {
  /** The part that sounds now. */
  readonly sounding: SpokenPart | undefined;
  /** Plays the parts one after another, each whole, and calls `onOver` after the last one. */
  readonly say: (parts: readonly SpokenPart[], onOver?: () => void) => void;
  /** Ends them without `onOver`. It touches no other sound. */
  readonly stop: () => void;
}

/**
 * Plays single words out of the clips of whole lines. The clock says when a word is over and not the player, so a clip
 * that does not load holds nothing up.
 */
export function useSpokenParts({ audio, clock, isOff }: TalkVoice): SpokenParts {
  const [sounding, setSounding] = useState<SpokenPart>();
  const cancelFrame = useRef<() => void>(undefined);

  const stop = useCallback(() => {
    if (cancelFrame.current === undefined) return;
    cancelFrame.current();
    cancelFrame.current = undefined;
    audio.stop();
    setSounding(undefined);
  }, [audio]);

  const say = useCallback(
    (parts: readonly SpokenPart[], onOver?: () => void) => {
      cancelFrame.current?.();
      const sayFrom = (index: number) => {
        const next = isOff ? -1 : parts.findIndex((part, at) => at >= index && momentsOf(part));
        const moments = next === -1 ? undefined : momentsOf(parts[next]);
        if (moments === undefined) {
          cancelFrame.current = undefined;
          setSounding(undefined);
          onOver?.();
          return;
        }
        const { url, from, to } = moments;
        audio.playPart(url, { from, to });
        setSounding(parts[next]);
        const isLast = next === parts.length - 1;
        const end = clock.now() + (to - from) * 1000 + (isLast ? 0 : pause);
        const wait = () => {
          cancelFrame.current = clock.nextFrame(() => {
            if (clock.now() < end) wait();
            else sayFrom(next + 1);
          });
        };
        wait();
      };
      sayFrom(0);
    },
    [audio, clock, isOff],
  );

  useEffect(() => stop, [stop]);

  return { sounding, say, stop };
}

/** Between two words of two people, in ms. */
const pause = 350;

interface ClipMoments {
  readonly url: string;
  readonly from: number;
  readonly to: number;
}

function momentsOf(part: SpokenPart | undefined): ClipMoments | undefined {
  const { url, timing } = part?.line.clip ?? {};
  const [from, to] = [timing?.starts[part?.from ?? 0], timing?.ends[(part?.to ?? 0) - 1]];
  if (url === undefined || from === undefined || to === undefined) return undefined;
  return { url, from, to };
}
