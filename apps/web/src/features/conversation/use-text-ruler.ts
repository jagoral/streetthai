import { useEffect, useMemo, useState } from "react";
import { roughRuler, type TextRuler } from "./line-fit.ts";

/**
 * Measures meanings and names in the fonts of the page. Before the fonts are there, and on the server, the
 * widths are rough.
 */
export function useTextRuler(meaningSize: number): TextRuler {
  const [hasFonts, setHasFonts] = useState(false);
  useEffect(() => {
    let isHere = true;
    void document.fonts.ready.then(() => isHere && setHasFonts(true));
    return () => {
      isHere = false;
    };
  }, []);
  return useMemo(
    () => (hasFonts ? fontRuler(meaningSize) : roughRuler) ?? roughRuler,
    [hasFonts, meaningSize],
  );
}

function fontRuler(meaningSize: number): TextRuler | undefined {
  const canvas = document.createElement("canvas").getContext("2d");
  if (canvas === null) return undefined;
  const { fontFamily } = getComputedStyle(document.body);
  const sound = getComputedStyle(document.documentElement).getPropertyValue("--st-font-sound");
  const widthIn = (font: string, text: string) => {
    canvas.font = font;
    return canvas.measureText(text).width;
  };
  return {
    meaning: (text) => widthIn(`500 ${meaningSize}px ${fontFamily}`, text),
    own: (text) => widthIn(`600 100px ${sound || fontFamily}`, text) / 100,
  };
}
