import { useEffect, useState } from "react";
import type { ClipPart } from "../../audio/part-player.ts";

export interface LitWord {
  /** The word that sounds alone, which stands on a tint for as long as it does. */
  readonly lit: number | undefined;
  readonly light: (word: number, part: ClipPart) => void;
}

/** Shows which word a tap plays, because a sound alone does not say whether the tap was heard. */
export function useLitWord(): LitWord {
  const [last, setLast] = useState<Light>();
  useEffect(() => {
    if (last === undefined) return undefined;
    const timer = setTimeout(() => setLast(undefined), last.milliseconds);
    return () => clearTimeout(timer);
  }, [last]);
  return {
    lit: last?.word,
    light: (word, { from, to }) =>
      setLast({ word, milliseconds: Math.max(shortestLight, (to - from) * 1000) }),
  };
}

interface Light {
  readonly word: number;
  readonly milliseconds: number;
}

const shortestLight = 600;
