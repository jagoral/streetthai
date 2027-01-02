import { useEffect, useState } from "react";
import type { LineVoice } from "../daily-talk/use-line-voice.ts";
import { eachFrame } from "../daily-talk/talk-clock.ts";
import { useVisitNow } from "./visit-now.ts";

/** How many of so many dots are full while a voice plays. They only count its time. */
export function useListening(
  { isPlaying, clipTime }: Pick<LineVoice, "isPlaying" | "clipTime">,
  dots: number,
): number {
  const { clock } = useVisitNow().voice;
  const [filled, setFilled] = useState(0);
  useEffect(() => {
    if (!isPlaying) return;
    const cancel = eachFrame(clock, () => {
      const time = clipTime();
      if (time !== undefined) setFilled(Math.ceil((time.position / time.length) * dots));
    });
    return () => {
      cancel();
      setFilled(0);
    };
  }, [clipTime, clock, dots, isPlaying]);
  return filled;
}
