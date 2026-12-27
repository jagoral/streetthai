import { thaiWords, type PhraseLine } from "@streetthai/content";
import { Fragment, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "../lib/utils.ts";

export interface ThaiToShowProps {
  line: Pick<PhraseLine, "thai" | "syllables">;
  /** For one of three lines on a low phone: 40px at most, so that somebody sees all three at once. */
  isOneOfMany?: boolean;
  /** Shares the words out over its rows, so that no single word stands alone on the last one. */
  isEven?: boolean;
  /** Steps down to 44px when the whole line then fits one row, so that the polite word is not alone. */
  isOneRow?: boolean;
}

/**
 * A stored Thai line for someone else to read, letter for letter. The type steps down from 54px
 * just enough for the widest word to fit a row, but never below 48px on the screen unless a prop says
 * otherwise. Rows break only between its Sound Spelling words, in every browser. A word still too wide for a row at 48px, as on
 * a phone narrower than 360px, breaks between its syllables. Thai that cannot be divided wraps as the
 * browser does it.
 */
export function ThaiToShow({
  line,
  isOneOfMany = false,
  isEven = false,
  isOneRow = false,
}: ThaiToShowProps) {
  const text = useRef<HTMLParagraphElement>(null);
  const [largest, smallest] = isOneOfMany ? [40, 36] : [54, 48];
  const [fontSize, setFontSize] = useState(largest);
  const words = useMemo(() => thaiWords(line), [line]);

  useLayoutEffect(() => {
    const element = text.current;
    if (element === null) return;
    const wordBoxes = [...element.querySelectorAll(wordSelector)];
    const fit = () => {
      const row = pixels(element, "width") - slack;
      const zoom = element.getBoundingClientRect().width / pixels(element, "width");
      const widest = Math.max(0, ...wordBoxes.map(unbrokenWidth)) / zoom;
      if (!(row > 0 && widest > 0)) return;
      const now = pixels(element, "fontSize");
      const fitting = Math.max(smallest / zoom, (row / widest) * now);
      const spaces = (line.thai.split(" ").length - 1) * now * spaceWidth;
      const wholeLine =
        wordBoxes.reduce((sum, word) => sum + unbrokenWidth(word), 0) / zoom + spaces;
      const whole = (row / wholeLine) * now;
      const wanted = isOneRow && whole * zoom >= smallestOnOneRow ? whole : fitting;
      setFontSize(Math.min(largest, wanted));
    };
    fit();
    const observer = new ResizeObserver(fit);
    for (const watched of [element, ...wordBoxes]) observer.observe(watched);
    return () => observer.disconnect();
  }, [line, words, largest, smallest, isOneRow]);

  return (
    <p
      ref={text}
      lang="th"
      data-slot="thai-to-show"
      className={cn(
        "pt-2 font-thai leading-[1.5] wrap-anywhere transition-none **:transition-none [text-rendering:geometricPrecision]",
        isEven ? "text-balance" : "text-wrap",
      )}
      style={{ fontSize }}
    >
      {words.length === 1
        ? line.thai
        : words.map((pieces, index) => {
            const word = pieces.join("");
            return (
              <Fragment key={index}>
                <span data-word="" className="inline-block">
                  {pieces.map((piece, place) => (
                    <Fragment key={place}>
                      {place > 0 && <wbr />}
                      <span className="whitespace-nowrap">{piece.trimEnd()}</span>
                    </Fragment>
                  ))}
                </span>
                {word.slice(word.trimEnd().length)}
              </Fragment>
            );
          })}
    </p>
  );
}

const slack = 0.5;
const smallestOnOneRow = 44;
/** At most this wide, in em. */
const spaceWidth = 0.35;
const wordSelector = "[data-word]";

function unbrokenWidth(word: Element): number {
  return [...word.querySelectorAll("span")].reduce(
    (sum, piece) => sum + piece.getBoundingClientRect().width,
    0,
  );
}

function pixels(element: Element, property: "width" | "fontSize"): number {
  return Number.parseFloat(getComputedStyle(element)[property]);
}
