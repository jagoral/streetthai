import { useEffect, useState } from "react";

export interface SaidAfterSoundProps {
  /** What changed on the screen, or `undefined` while there is nothing to say. */
  text: string | undefined;
  /** Whether the change plays a clip, or may still get one. Without one the text is said at once. */
  hasSound: boolean;
  /** Whether that clip plays, or is about to. */
  isSounding: boolean;
}

/**
 * Tells a screen reader what a key or a tap brought to the screen, once the Thai that it started has ended or
 * was stopped, and not over it. What is there when the screen opens is no news.
 */
export function SaidAfterSound({ text, hasSound, isSounding }: SaidAfterSoundProps) {
  const [last, setLast] = useState({ text, isSounding });
  const [news, setNews] = useState<string | undefined>(undefined);
  const [isDue, setIsDue] = useState(false);
  if (last.text !== text) {
    setLast({ text, isSounding });
    setNews(text);
    setIsDue(false);
  } else if (last.isSounding !== isSounding) {
    setLast({ text, isSounding });
    if (!isSounding) setIsDue(true);
  } else if (!hasSound && !isDue) {
    setIsDue(true);
  }
  return (
    <p aria-live="polite" data-slot="said-after-sound" className="sr-only">
      {isDue && news}
    </p>
  );
}

export interface SaidOnArrivalProps {
  text: string;
}

/** Names a page whose title cannot take the focus. The line is there before its text, so that it is heard. */
export function SaidOnArrival({ text }: SaidOnArrivalProps) {
  const [said, setSaid] = useState<string | undefined>(undefined);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setSaid(text));
    return () => cancelAnimationFrame(frame);
  }, [text]);
  return (
    <p aria-live="polite" data-slot="said-on-arrival" className="sr-only">
      {said}
    </p>
  );
}
