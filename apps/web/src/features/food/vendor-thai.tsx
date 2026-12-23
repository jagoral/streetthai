import { thaiWords, type DishSentence } from "@streetthai/content";
import { Fragment, useLayoutEffect, useMemo, useRef, useState } from "react";

export interface VendorThaiProps {
  sentence: DishSentence;
}

/**
 * A stored Thai sentence for someone else to read, letter for letter. Rows break only between its
 * Sound Spelling words, in every browser, and the type steps down from 54px just enough for the
 * widest word to fit a row. Thai that cannot be divided into words wraps as the browser does it.
 */
export function VendorThai({ sentence }: VendorThaiProps) {
  const text = useRef<HTMLParagraphElement>(null);
  const [fontSize, setFontSize] = useState(largest);
  const words = useMemo(() => thaiWords(sentence), [sentence]);

  useLayoutEffect(() => {
    const element = text.current;
    if (element === null) return;
    const spans = [...element.querySelectorAll("span")];
    const fit = () => {
      const row = pixels(element, "width") - slack;
      const widest = Math.max(
        0,
        ...spans.map((word) => pixels(word, "width") / pixels(word, "fontSize")),
      );
      if (row > 0 && widest > 0) setFontSize(Math.min(largest, row / widest));
    };
    fit();
    const observer = new ResizeObserver(fit);
    for (const watched of [element, ...spans]) observer.observe(watched);
    return () => observer.disconnect();
  }, [words]);

  return (
    <p
      ref={text}
      lang="th"
      data-slot="vendor-thai"
      className="pt-2 font-thai leading-[1.5] text-wrap wrap-anywhere transition-none **:transition-none [text-rendering:geometricPrecision]"
      style={{ fontSize }}
    >
      {words.length === 1
        ? sentence.thai
        : words.map((word, index) => (
            <Fragment key={index}>
              <span className="inline-block whitespace-nowrap">{word.trimEnd()}</span>
              {word.slice(word.trimEnd().length)}
            </Fragment>
          ))}
    </p>
  );
}

const largest = 54;
const slack = 0.5;

function pixels(element: Element, property: "width" | "fontSize"): number {
  return Number.parseFloat(getComputedStyle(element)[property]);
}
