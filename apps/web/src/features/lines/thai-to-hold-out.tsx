import { thaiWords, type PhraseLine } from "@streetthai/content";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { fitThai, thaiLineHeight, type FittedThai } from "./fit-thai.ts";

export interface ThaiToHoldOutProps {
  line: Pick<PhraseLine, "thai" | "syllables">;
  /** The size of the largest letters, in px. */
  largest: number;
}

/**
 * A Thai line for somebody else to read from half a metre away, letter for letter: as large as its room allows, and
 * broken only between its words.
 */
export function ThaiToHoldOut({ line, largest }: ThaiToHoldOutProps) {
  const room = useRef<HTMLParagraphElement>(null);
  const measured = useRef<HTMLSpanElement>(null);
  const words = useMemo(() => thaiWords(line).map((pieces) => pieces.join("")), [line]);
  const [fitted, setFitted] = useState<FittedThai>();

  useLayoutEffect(() => {
    const [box, ruler] = [room.current, measured.current];
    if (box === null || ruler === null) return;
    const fit = () => {
      const widths = [...ruler.children].map((word) => widthOf(word) / rulerSize);
      const { clientWidth, clientHeight } = box;
      if (clientWidth === 0 || widths.includes(0)) return;
      setFitted(fitThai(widths, { width: clientWidth - slack, height: clientHeight, largest }));
    };
    fit();
    const observer = new ResizeObserver(fit);
    for (const part of [box, ...ruler.children]) observer.observe(part);
    return () => observer.disconnect();
  }, [largest, words]);

  return (
    <p
      ref={room}
      lang="th"
      data-slot="thai-to-hold-out"
      className="relative flex min-h-0 flex-1 flex-col justify-center-safe overflow-y-auto font-thai font-medium lg:items-center"
      style={{ fontSize: fitted?.fontSize, lineHeight: thaiLineHeight }}
    >
      <span
        ref={measured}
        aria-hidden="true"
        data-slot="ruler"
        className="invisible absolute flex size-0 overflow-hidden whitespace-pre *:shrink-0"
        style={{ fontSize: rulerSize }}
      >
        {words.map((word, index) => (
          <span key={index}>{word}</span>
        ))}
      </span>
      {fitted === undefined
        ? line.thai
        : fitted.rows.map((row) => (
            <span key={row[0]} className="block whitespace-pre">
              {row.map((place) => words[place]).join("")}
            </span>
          ))}
    </p>
  );
}

/** Without the growth of the screen that opens, which a rectangle would have in it. */
function widthOf(word: Element): number {
  return Number.parseFloat(getComputedStyle(word).width) || 0;
}

/** Browsers lay out in small fractions of a pixel, in px. */
const slack = 1;
const rulerSize = 100;
