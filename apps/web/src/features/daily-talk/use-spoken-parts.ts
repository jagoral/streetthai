import type { SpokenLine } from "@streetthai/content";
import { useCallback, useEffect, useRef, useState } from "react";
import { eachFrame } from "./talk-clock.ts";
import { useTellsSound, type TalkVoice } from "./talk-voice.ts";

export interface SpokenPart {
  readonly line: SpokenLine;
  /** Its first syllable, and the one after its last. */
  readonly from: number;
  readonly to: number;
}

export interface SpokenParts {
  readonly sounding: SpokenPart | undefined;
  /**
   * Plays the parts one after another, each whole, and calls `onOver` after the last one. When the sound goes off in
   * between, that is at once.
   */
  readonly say: (parts: readonly SpokenPart[], onOver?: () => void) => void;
  /** Ends them without `onOver`. */
  readonly stop: () => void;
}

/**
 * Plays single words out of the clips of whole lines. The clock says when a word is over and not the player, so a clip
 * that does not load holds nothing up.
 */
export function useSpokenParts({ audio, clock, isOff, onSound }: TalkVoice): SpokenParts {
  const [sounding, setSounding] = useState<SpokenPart>();
  useTellsSound({ onSound }, sounding !== undefined);
  const running = useRef<RunningParts>(undefined);

  const stop = useCallback(() => {
    if (running.current === undefined) return;
    running.current.cancel();
    running.current = undefined;
    audio.stop();
    setSounding(undefined);
  }, [audio]);

  const say = useCallback(
    (parts: readonly SpokenPart[], onOver?: () => void) => {
      stop();
      const sayFrom = (index: number) => {
        running.current?.cancel();
        const next = isOff ? -1 : parts.findIndex((part, at) => at >= index && momentsOf(part));
        const moments = next === -1 ? undefined : momentsOf(parts[next]);
        if (moments === undefined) {
          running.current = undefined;
          setSounding(undefined);
          onOver?.();
          return;
        }
        const { url, from, to } = moments;
        audio.playPart(url, { from, to });
        setSounding(parts[next]);
        const isLast = next === parts.length - 1;
        const end = clock.now() + (to - from) * 1000 + (isLast ? 0 : pauseBetweenParts);
        const cancel = eachFrame(clock, () => {
          if (clock.now() >= end) sayFrom(next + 1);
        });
        running.current = { cancel, onOver };
      };
      sayFrom(0);
    },
    [audio, clock, isOff, stop],
  );

  useEffect(() => {
    if (!isOff) return;
    const onOver = running.current?.onOver;
    stop();
    onOver?.();
  }, [isOff, stop]);

  useEffect(() => stop, [stop]);

  return { sounding, say, stop };
}

const pauseBetweenParts = 350;

interface RunningParts {
  readonly cancel: () => void;
  readonly onOver: (() => void) | undefined;
}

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
