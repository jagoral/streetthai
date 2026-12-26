import { thaiWords, type PhraseLine } from "@streetthai/content";
import { Fragment, useLayoutEffect, useMemo, useRef, useState } from "react";

export interface ThaiToShowProps {
  line: Pick<PhraseLine, "thai" | "syllables">;
  /** For one of three lines on a low phone: 40px at most, so that somebody sees all three at once. */
  isOneOfMany?: boolean;
}

/**
 * A stored Thai line for someone else to read, letter for letter. The type steps down from 54px
 * just enough for the widest word to fit a row, but never below 48px on the screen. Rows break only
 * between its Sound Spelling words, in every browser. A word still too wide for a row at 48px, as on
 * a phone narrower than 360px, breaks between its syllables. Thai that cannot be divided wraps as the
 * browser does it.
 */
export function ThaiToShow({ line, isOneOfMany = false }: ThaiToShowProps) {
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
      const fitting = (row / widest) * pixels(element, "fontSize");
      setFontSize(Math.min(largest, Math.max(smallest / zoom, fitting)));
    };
    fit();
    const observer = new ResizeObserver(fit);
    for (const watched of [element, ...wordBoxes]) observer.observe(watched);
    return () => observer.disconnect();
  }, [words, largest, smallest]);

  return (
    <p
      ref={text}
      lang="th"
      data-slot="thai-to-show"
      className="pt-2 font-thai leading-[1.5] text-wrap wrap-anywhere transition-none **:transition-none [text-rendering:geometricPrecision]"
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
