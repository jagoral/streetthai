import { toneStrokePath } from "@streetthai/ui";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "../../lib/utils.ts";
import { toneText } from "../../components/tone-syllables.tsx";
import { streetWords, type StreetLine, type StreetWord } from "./street-talk.ts";

export interface StreetToneLineProps {
  line: StreetLine;
  /** `large` for the line that sounds, `small` for a line beside it, `answer` inside a button. */
  size: "large" | "small" | "answer";
  hasWords: boolean;
  /** Thin and dim until its voice has drawn it once. Otherwise every stroke is whole. */
  isWaiting?: boolean;
  /** Tells on each frame how far a syllable was heard, 0 to 1. The strokes follow it. */
  follow?: ((draw: StrokeDrawer) => () => void) | undefined;
  /** Makes each word a button that hears it alone. */
  onWord?: (word: number) => void;
}

/** Shows how much of each syllable was heard, in the order of the line. Empty while the line is silent. */
export type StrokeDrawer = (heard: readonly number[]) => void;

/**
 * A line as its tone strokes, which shine like tubes over the lane, with or without its words. It keeps to
 * the width that it has: a long line breaks once, between two words, where both rows are about as long.
 */
export function StreetToneLine({
  line,
  size,
  hasWords,
  isWaiting = false,
  follow,
  onWord,
}: StreetToneLineProps) {
  const row = useRef<HTMLSpanElement>(null);
  const wasHeard = useRef(!isWaiting);
  useEffect(() => {
    if (follow === undefined) return;
    const strokes = [...(row.current?.querySelectorAll<SVGPathElement>("path") ?? [])];
    let isDrawn = false;
    return follow((heard) => {
      const sounds = heard.length > 0;
      if (!sounds && isDrawn) return;
      isDrawn = !sounds;
      wasHeard.current ||= sounds;
      for (const [index, path] of strokes.entries()) {
        const tone = line.syllables[index]?.tone;
        if (tone === undefined) continue;
        const share = sounds ? (heard[index] ?? 0) : 1;
        path.setAttribute("d", toneStrokePath(tone, share > 0 ? Math.max(0.03, share) : 1));
        path.parentElement?.toggleAttribute("data-heard", share > 0 && wasHeard.current);
      }
    });
  }, [follow, line]);

  const words = streetWords(line);
  const rows = size === "large" ? rowsOf(words) : [words];
  const widths = rows.map((of) => widthOf(of, hasWords));
  const room: LineRoom = {
    "--street-row": Math.max(...widths).toFixed(2),
    "--street-line": widths.reduce((sum, width) => sum + width).toFixed(2),
  };

  return (
    <span
      ref={row}
      aria-hidden={onWord === undefined}
      className="street-line"
      data-size={size}
      style={room}
    >
      {rows.map((of) => (
        <span key={of[0]?.[0]?.from} className="flex">
          {of.map((word) => (
            <Word
              key={word[0]?.from}
              label={spokenWord(word)}
              onHear={onWord && (() => onWord(words.indexOf(word)))}
            >
              {word.map(({ spelling, tone, joinsNext, from }) => (
                <span key={from} className={cn("flex flex-col", toneText[tone])}>
                  {hasWords && (
                    <span className="font-sound leading-[1.3] font-semibold">
                      {spelling}
                      {joinsNext && "-"}
                    </span>
                  )}
                  <svg
                    viewBox="0 0 1 1"
                    preserveAspectRatio="none"
                    className="street-stroke"
                    data-heard={isWaiting ? undefined : ""}
                    style={{ width: hasWords ? undefined : `${strokeWidth(spelling)}em` }}
                  >
                    <path d={toneStrokePath(tone)} />
                  </svg>
                </span>
              ))}
            </Word>
          ))}
        </span>
      ))}
    </span>
  );
}

/** A line as text for a screen reader, without the hyphens of the page. */
export function spokenLine(line: StreetLine): string {
  return streetWords(line).map(spokenWord).join(" ");
}

interface WordProps {
  label: string;
  onHear: (() => void) | undefined;
  children: ReactNode;
}

function Word({ label, onHear, children }: WordProps) {
  return onHear === undefined ? (
    <span className="street-line-word flex">{children}</span>
  ) : (
    <button
      type="button"
      lang="th-Latn"
      aria-label={label}
      className="street-line-word street-tap flex"
      onClick={onHear}
    >
      {children}
    </button>
  );
}

function spokenWord(word: StreetWord): string {
  return word.map(({ spelling }) => spelling).join("");
}

/** The width of the widest row, and of all rows side by side, in sizes of the letters. */
interface LineRoom extends CSSProperties {
  readonly "--street-row": string;
  readonly "--street-line": string;
}

/** One row, or two for a line of more than five syllables. */
function rowsOf(words: readonly StreetWord[]): readonly (readonly StreetWord[])[] {
  if (words.flat().length <= 5) return [words];
  const breaks = words.slice(1).map((_, index) => {
    const rows = [words.slice(0, index + 1), words.slice(index + 1)] as const;
    return { rows, widest: Math.max(...rows.map((of) => widthOf(of, true))) };
  });
  return breaks.reduce((best, next) => (next.widest < best.widest ? next : best)).rows;
}

/** About how wide words are, in sizes of their letters. */
function widthOf(words: readonly StreetWord[], hasWords: boolean): number {
  const syllables = words.flat();
  const letters = syllables.reduce(
    (sum, { spelling, joinsNext }) =>
      sum +
      (hasWords ? lettersOf(spelling) * 0.62 + (joinsNext ? 0.36 : 0) : strokeWidth(spelling)),
    0,
  );
  return letters + words.length * 0.28;
}

function strokeWidth(spelling: string): number {
  return Math.max(1, lettersOf(spelling) * 0.56);
}

function lettersOf(spelling: string): number {
  return spelling.normalize("NFD").replaceAll(/\p{M}/gu, "").length;
}
