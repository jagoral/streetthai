import { useLayoutEffect, useRef } from "react";

export interface TextRulerProps {
  texts: readonly string[];
  /** The type of the texts. */
  className: string;
  /** Hears the width of each text in px, again when the font has loaded or the text size changes. */
  onWidths: (widths: readonly number[]) => void;
}

/**
 * Measures how wide texts are on one line, without showing them. It reads the width from the layout, because a
 * line that grows out of a card is drawn smaller at first, and its box on the screen with it.
 */
export function TextRuler({ texts, className, onWidths }: TextRulerProps) {
  const ruler = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const element = ruler.current;
    if (element === null) return;
    const measure = () =>
      onWidths(
        [...element.children].map((text) => Number.parseFloat(getComputedStyle(text).width)),
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [onWidths, texts]);

  return (
    <span
      ref={ruler}
      aria-hidden="true"
      data-slot="text-ruler"
      className="pointer-events-none invisible absolute flex flex-col items-start"
    >
      {texts.map((text, index) => (
        <span key={index} className={`whitespace-nowrap ${className}`}>
          {text}
        </span>
      ))}
    </span>
  );
}
