import { createContentCatalog, sentenceStarts, voices } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import {
  fitLine,
  fitLineBySentence,
  lineWidth,
  spokenWords,
  type FitLineOptions,
} from "@streetthai/ui";
import { expect, test } from "vitest";
import { TextRuler } from "../src/components/text-ruler.tsx";
import { meantWords } from "../src/features/phrases/word-meanings.ts";
import { largestWords, stageWidth } from "../src/stage/stage-frame.tsx";
import { meaningGap, StageWords } from "../src/stage/stage-words.tsx";
import { allPhrases } from "./all-phrases.ts";
import { mountScreen, useRidePage } from "./ball-ride-harness.tsx";
import { framesPassed, loadFonts, textBoxOf } from "./screen-checks.ts";

useRidePage([1280, 800]);

const windows = [
  { width: 1024, height: 768, scale: 1, room: 240 },
  { width: 1280, height: 800, scale: 1, room: 250 },
  { width: 1440, height: 900, scale: 1, room: 370 },
  { width: 1920, height: 1080, scale: 1, room: 480 },
];

/** The space that Home has for its words, measured on its page with every free phrase. */
const homes = [
  { name: "Home, 1024 x 768", width: 848, room: 271, largest: 130, largestInTwoRows: 46 },
  { name: "Home, 1280 x 720", width: 1072, room: 226, largest: 122, largestInTwoRows: 46 },
  { name: "Home, 1440 x 900", width: 1232, room: 386, largest: 153, largestInTwoRows: 60 },
];

/** The part of the empty space beside a stage that a drawn line may use, because its letters are only estimated. */
const sideSpace = 24;

const lines = (await allPhrases(createContentCatalog("internal", committedLibrary)))
  .flatMap(({ id, lines: own, replyVariants }) =>
    voices.flatMap((voice) =>
      [own, ...replyVariants.map((reply) => reply.lines)].map((said) => ({
        id,
        line: said[voice],
      })),
    ),
  )
  .filter(({ line }) => meantWords(line).length > 0);

type LibraryLine = (typeof lines)[number]["line"];

/** The lines with the most text under their words. */
const fullest = lines
  .toSorted((one, other) => meaningLetters(other.line) - meaningLetters(one.line))
  .slice(0, 200);

test("in every line of the library, the meanings stand apart, each under its own word, at every size of a stage", async () => {
  const texts = [
    ...new Set(lines.flatMap(({ line }) => meantWords(line).map(({ meaning }) => meaning))),
  ];
  let measured: readonly number[] = [];
  mountScreen(() => (
    <div data-stage="" style={{ transform: "scale(0.49)" }}>
      <TextRuler
        texts={texts}
        className="text-ui-md font-normal"
        onWidths={(widths) => {
          measured = widths;
        }}
      />
    </div>
  ));
  await loadFonts();
  await expect.poll(() => measured).toHaveLength(texts.length);
  await framesPassed();
  const stage = grownStage();
  const drawn = [...stage.querySelectorAll("[aria-hidden] > *")].map(
    (text) => textBoxOf(text).width,
  );
  expect(drawn).toHaveLength(texts.length);
  const widthsOf = (line: LibraryLine, widths: readonly number[]) =>
    meantWords(line).map(({ meaning }) => widths[texts.indexOf(meaning)] ?? 0);

  const stages = [
    ...windows.map(({ room, ...window }) => ({
      name: `${window.width}`,
      options: { width: stageWidth(window), room, ...largestWords(window) },
      fit: (options: FitLineOptions, line: LibraryLine) =>
        fitLineBySentence(options, sentenceStarts(line)),
    })),
    ...homes.map(({ name, ...options }) => ({
      name,
      options: { ...options, smallest: 40, look: "home" as const },
      fit: fitLine,
    })),
  ];
  const faults = stages.flatMap(({ name: stageName, options, fit }) => {
    const { width } = options;
    return lines.flatMap(({ id, line }) => {
      const meanings = { widths: widthsOf(line, measured), gap: meaningGap, height: 32 };
      const { rows } = fit({ ...options, syllables: line.syllables, meanings }, line);
      const real = widthsOf(line, drawn);
      return rows.flatMap(({ from, to, size, places }) => {
        const words = spokenWords(line.syllables.slice(from, to));
        const first = spokenWords(line.syllables.slice(0, from)).length;
        let x = 0;
        const placed = words.map((word, index): Placed => {
          const text = real[first + index] ?? 0;
          const left = x + (places?.lefts[index] ?? 0);
          const over = { left: x, right: x + lineWidth(word) * size.word };
          x += places?.advances[index] ?? 0;
          return { name: `${stageName}, ${id}`, box: { left, right: left + text }, word: over };
        });
        return faultsOf(placed, width + 1);
      });
    });
  });
  expect(faults).toEqual([]);
});

test("a stage that grows out of a card draws its meanings apart, each under its own word", async () => {
  const window = { width: 1280, height: 800, scale: 1 };
  mountScreen(() => (
    <div data-stage="" style={{ width: stageWidth(window), transform: "scale(0.49)" }}>
      {fullest.map(({ id, line }, index) => (
        <div key={index} data-line={id} className="flex h-62">
          <StageWords
            syllables={line.syllables}
            thai=""
            {...largestWords(window)}
            fit={(options) => fitLineBySentence(options, sentenceStarts(line))}
            meanings={meantWords(line).map(({ meaning }) => meaning)}
          />
        </div>
      ))}
    </div>
  ));
  await loadFonts();
  await expect.poll(() => document.querySelector('[data-slot="word-meaning"]')).not.toBeNull();
  await framesPassed();
  const stage = grownStage();
  const { right } = stage.getBoundingClientRect();
  const drawn = [...stage.querySelectorAll("[data-line]")];
  expect(drawn).toHaveLength(fullest.length);
  const faults = drawn.flatMap((line) =>
    [...line.querySelectorAll('[data-slot="stage-row"]')].flatMap((row) =>
      faultsOf(
        [...row.querySelectorAll('[data-slot="word-meaning"]')].map((meaning) => ({
          name: `${line.getAttribute("data-line")}: ${meaning.textContent}`,
          box: textBoxOf(meaning),
          word: wordOver(meaning),
        })),
        right + sideSpace,
      ),
    ),
  );
  expect(faults).toEqual([]);
});

/** The stage at the end of its way out of the card. */
function grownStage(): HTMLElement {
  const stage = document.querySelector<HTMLElement>("[data-stage]");
  if (stage === null) throw new Error("no stage");
  stage.style.transform = "none";
  return stage;
}

interface Span {
  readonly left: number;
  readonly right: number;
}

interface Placed {
  readonly name: string;
  readonly box: Span;
  readonly word: Span;
}

/** What is wrong with the meanings of a row: two that touch, one over the edge, or one beside its word. */
function faultsOf(row: readonly Placed[], edge: number): readonly string[] {
  return row.flatMap(({ name, box, word }, index) => {
    const next = row[index + 1]?.box.left ?? Number.POSITIVE_INFINITY;
    const reach = Math.min(box.right, word.right) - Math.max(box.left, word.left);
    const least = Math.min(box.right - box.left, word.right - word.left) - 2.5;
    return [
      ...(next - box.right < 10 ? [`${name} touches the next one`] : []),
      ...(box.right > edge ? [`${name} is over the edge`] : []),
      ...(reach < least ? [`${name} is not under its word`] : []),
    ];
  });
}

/** From the first letter to the last of the word that a meaning belongs to. */
function wordOver(meaning: Element): Span {
  const first = meaning.closest('[data-slot="stage-syllable"]');
  let last = first;
  while (last?.querySelector("[data-joins]") && last.nextElementSibling) {
    last = last.nextElementSibling;
  }
  return { left: letters(first)?.left ?? 0, right: letters(last)?.right ?? 0 };
}

function meaningLetters(line: LibraryLine): number {
  return meantWords(line).reduce((total, { meaning }) => total + meaning.length, 0);
}

function letters(syllable: Element | null): DOMRect | undefined {
  return syllable?.querySelector('[data-slot="tone-syllable-text"]')?.getBoundingClientRect();
}
