import type { Syllable } from "@streetthai/content";
import {
  phraseSizes,
  toneStrokePath,
  toneStrokeTop,
  type PhraseSize,
  type PhraseSizeName,
  type Tone,
} from "@streetthai/ui";
import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "../lib/utils.ts";

export interface ToneSyllablesProps {
  syllables: readonly Syllable[];
  /** The largest size the phrase may take. It steps down until every word fits a row. */
  size?: PhraseSizeName;
}

/**
 * A phrase as ch.06 tone syllables: each Sound Spelling syllable in its tone colour (mid is ink)
 * stands above its tone stroke, as high as the voice. Syllables that join the next one form one
 * hyphenated word. Rows break between words; a word breaks after a hyphen only when it is wider than
 * a row at every size.
 */
export function ToneSyllables({ syllables, size: largest = "phrase" }: ToneSyllablesProps) {
  const container = useRef<HTMLDivElement>(null);
  const phrase = words(syllables);
  const [measured, setMeasured] = useState<PhraseSizeName | undefined>(undefined);
  const sizeName = measured ?? fittingSize(estimatedWidths(phrase), typicalRowWidth, largest);
  const size = phraseSizes[sizeName];

  useLayoutEffect(() => {
    const element = container.current;
    if (element === null) return;
    const fit = () => {
      const rowWidth = Number.parseFloat(getComputedStyle(element).width);
      if (!(rowWidth > 0)) return;
      const widths = measuredWidths(element);
      const steady = fittingSize(widths, rowWidth - measuringSlack, largest);
      setMeasured((current) =>
        current === steady ? current : fittingSize(widths, rowWidth, largest),
      );
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    for (const text of element.querySelectorAll(syllableText)) observer.observe(text);
    return () => observer.disconnect();
  }, [largest, syllables]);

  return (
    <div
      ref={container}
      data-slot="tone-syllables"
      data-size={sizeName}
      className="flex min-w-0 flex-wrap items-start font-sound font-semibold transition-none **:transition-none"
      style={{
        columnGap: `${wordGap}em`,
        fontSize: size.word,
        lineHeight: `${size.wordLineHeight}px`,
      }}
    >
      {phrase.map((word, wordIndex) => (
        <span key={wordIndex} data-slot="tone-word" className="flex min-w-0 flex-wrap items-start">
          {word.map((syllable, syllableIndex) => (
            <ToneSyllable
              key={syllableIndex}
              syllable={syllable}
              joinsPrevious={syllableIndex > 0}
              size={size}
            />
          ))}
        </span>
      ))}
    </div>
  );
}

const wordGap = 0.36;
const joinGap = 0.215;
const strokeClearance = 2;
const syllableText = '[data-slot="tone-syllable-text"]';
const measuringSlack = 1;
const typicalRowWidth = 312;
const typicalLetterWidth = 0.6;
const maxPhraseRows = 2;

const toneText = {
  mid: "text-tone-mid",
  low: "text-tone-low",
  falling: "text-tone-falling",
  high: "text-tone-high",
  rising: "text-tone-rising",
} as const satisfies Record<Tone, string>;

interface ToneSyllableProps {
  syllable: Syllable;
  joinsPrevious: boolean;
  size: PhraseSize;
}

function ToneSyllable({ syllable, joinsPrevious, size }: ToneSyllableProps) {
  const { tone, soundSpelling, joinsNext } = syllable;
  const startInset = strokeInset(joinsPrevious ? joinGap : wordGap, size);
  const endInset = strokeInset(joinsNext ? joinGap : wordGap, size);
  const hyphenWidth = joinsNext ? joinGap * size.word : 0;

  return (
    <span
      data-tone={tone}
      className={cn("relative block shrink-0 whitespace-nowrap", toneText[tone])}
      style={{ height: size.rowHeight }}
    >
      <span
        data-slot="tone-syllable-text"
        className="relative block"
        style={{ top: size.strokesTop + toneStrokeTop(tone) * size.high - size.wordToStroke }}
      >
        {soundSpelling}
        {joinsNext && (
          <span
            aria-hidden="true"
            className="relative -top-[0.1em] inline-block text-tone-mid"
            style={{ width: hyphenWidth }}
          >
            <span className="text-[0.67em]">-</span>
          </span>
        )}
      </span>
      <svg
        aria-hidden="true"
        data-slot="tone-stroke"
        viewBox="0 0 1 1"
        preserveAspectRatio="none"
        className="absolute overflow-visible"
        style={{
          top: size.strokesTop,
          left: startInset,
          width: `calc(100% - ${startInset + endInset + hyphenWidth}px)`,
          height: size.high,
        }}
        fill="none"
        stroke="currentColor"
        strokeWidth={size.stroke}
        strokeLinecap="round"
      >
        <path d={toneStrokePath(tone)} vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="sr-only">{` ${tone} tone`}</span>
    </span>
  );
}

function strokeInset(gap: number, size: PhraseSize): number {
  return Math.max(0, (size.stroke + strokeClearance - gap * size.word) / 2);
}

function fittingSize(
  phrase: readonly (readonly number[])[],
  rowWidth: number,
  largest: PhraseSizeName,
): PhraseSizeName {
  const wordWidths = phrase.map((word) => word.reduce((total, width) => total + width, 0));
  const fits = (widths: readonly number[], name: PhraseSizeName) =>
    widths.every((width) => width * phraseSizes[name].word <= rowWidth);
  const candidates = sizesUpTo(largest).filter(
    (name) =>
      name !== "phrase" || rowCount(wordWidths, rowWidth / phraseSizes[name].word) <= maxPhraseRows,
  );
  return (
    candidates.find((name) => fits(wordWidths, name)) ??
    candidates.find((name) => name !== "phrase" && fits(phrase.flat(), name)) ??
    "list"
  );
}

function sizesUpTo(largest: PhraseSizeName): readonly PhraseSizeName[] {
  const names = ["phrase", "long", "list"] as const satisfies readonly PhraseSizeName[];
  return names.slice(names.indexOf(largest));
}

function rowCount(wordWidths: readonly number[], rowWidth: number): number {
  let rows = 1;
  let used = 0;
  for (const width of wordWidths) {
    const next = used === 0 ? width : used + wordGap + width;
    if (used > 0 && next > rowWidth) rows += 1;
    used = used > 0 && next > rowWidth ? width : next;
  }
  return rows;
}

function measuredWidths(container: HTMLElement): readonly (readonly number[])[] {
  return [...container.children].map((word) =>
    [...word.querySelectorAll(syllableText)].map((text) => {
      const { width, fontSize } = getComputedStyle(text);
      return Number.parseFloat(width) / Number.parseFloat(fontSize);
    }),
  );
}

function estimatedWidths(phrase: readonly (readonly Syllable[])[]): readonly (readonly number[])[] {
  return phrase.map((word) =>
    word.map(
      ({ soundSpelling, joinsNext }) =>
        soundSpelling.normalize("NFD").replace(/\p{M}/gu, "").length * typicalLetterWidth +
        (joinsNext ? joinGap : 0),
    ),
  );
}

function words(syllables: readonly Syllable[]): Syllable[][] {
  const grouped: Syllable[][] = [];
  let current: Syllable[] = [];
  for (const syllable of syllables) {
    current.push(syllable);
    if (!syllable.joinsNext) {
      grouped.push(current);
      current = [];
    }
  }
  if (current.length > 0) grouped.push(current);
  return grouped;
}
