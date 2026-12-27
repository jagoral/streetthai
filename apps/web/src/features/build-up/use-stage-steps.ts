import {
  fitLine,
  layOutSteps,
  spokenWords,
  widthWithMeanings,
  wordAdvances,
  type LineSyllable,
  type PlacedWord,
  type StepLayout,
} from "@streetthai/ui";
import { useCallback, useLayoutEffect, useMemo, useState, type RefObject } from "react";
import { largestWords } from "../../stage/stage-frame.tsx";
import { useStageWindow, type StageWindow } from "../../stage/stage-window.ts";
import type { BuildUpWords } from "./step-words.ts";

export interface StageSteps {
  /** `undefined` until the stage was measured. */
  readonly layouts: readonly StepLayout[] | undefined;
  /** How far from the top of the stage the line of each step starts, in px. */
  readonly tops: readonly number[];
  /** The least height of the space of the finished sentence, over the reply cards. */
  readonly least: number;
  readonly rulers: readonly StageRuler[];
}

/** Meanings to measure in one type, and where their widths go. */
export interface StageRuler {
  readonly texts: readonly string[];
  readonly className: string;
  readonly onWidths: (widths: readonly number[]) => void;
}

/** The type of the meanings on a desktop stage: those of the finished sentence are as in its phrase. */
export const stageMeanings = {
  step: "text-[1.25rem] leading-[1.6875rem]",
  sentence: "text-ui-md",
} as const;

/**
 * Lays out every step for a desktop stage. A step stands in the middle of the whole stage, as large as one
 * row allows. The finished sentence stands at the top, over the reply cards, as large as `StageWords` sets it.
 */
export function useStageSteps(
  stage: RefObject<HTMLElement | null>,
  { steps }: BuildUpWords,
  firstRow: number | undefined,
): StageSteps {
  const window = useStageWindow();
  const [room, setRoom] = useState<Room | undefined>(undefined);
  const [step, sentence] = [useMeanings(steps.slice(0, -1)), useMeanings(steps.slice(-1))];

  useLayoutEffect(() => {
    const element = stage.current;
    const area = element?.querySelector('[data-slot="step-area"]');
    if (element === null || area === null || area === undefined) return;
    const measure = () => {
      const next = {
        width: element.clientWidth,
        whole: element.clientHeight,
        sentence: area.clientHeight,
      };
      if (next.width > 0) setRoom((last) => (isSameRoom(last, next) ? last : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    observer.observe(area);
    return () => observer.disconnect();
  }, [stage]);

  const laidOut = useMemo(
    () =>
      room && layOut({ steps, window, room, firstRow, widthOf: [step.widthOf, sentence.widthOf] }),
    [firstRow, room, sentence.widthOf, step.widthOf, steps, window],
  );

  return {
    layouts: laidOut?.layouts,
    tops: laidOut?.tops ?? [],
    least: laidOut?.least ?? 0,
    rulers: [
      { ...step.ruler, className: `${stageMeanings.step} font-medium` },
      { ...sentence.ruler, className: `${stageMeanings.sentence} font-medium` },
    ],
  };
}

type Steps = BuildUpWords["steps"];
type WidthOf = (meaning: string) => number;

interface Meanings {
  readonly widthOf: WidthOf;
  readonly ruler: Omit<StageRuler, "className">;
}

function useMeanings(steps: Steps): Meanings {
  const key = [
    ...new Set(
      steps.flatMap(({ words, hasMeanings }) =>
        hasMeanings ? words.map(({ meaning }) => meaning) : [],
      ),
    ),
  ].join("\n");
  const texts = useMemo(() => (key === "" ? [] : key.split("\n")), [key]);
  const [widths, onWidths] = useState<readonly number[]>([]);
  const widthOf = useCallback(
    (meaning: string) => widths[texts.indexOf(meaning)] ?? 0,
    [texts, widths],
  );
  return { widthOf, ruler: { texts, onWidths } };
}

/** The space for the words, in px: of the whole stage, and of the part over the reply cards. */
interface Room {
  readonly width: number;
  readonly whole: number;
  readonly sentence: number;
}

interface LayOutOptions {
  readonly steps: Steps;
  readonly window: StageWindow;
  readonly room: Room;
  readonly firstRow: number | undefined;
  /** The widths of the meanings of a step, and of those of the finished sentence. */
  readonly widthOf: readonly [WidthOf, WidthOf];
}

function layOut({
  steps,
  window,
  room,
  firstRow,
  widthOf: [inStep, inSentence],
}: LayOutOptions): Omit<StageSteps, "rulers"> {
  const { scale } = window;
  const lines = steps.map(({ words, hasMeanings }, index) => ({
    syllables: words.flatMap(({ syllables }) => syllables),
    meanings: hasMeanings
      ? words.map(({ meaning }) => (index < steps.length - 1 ? inStep : inSentence)(meaning))
      : [],
    room: room.whole,
  }));
  const early = layOutSteps(lines.slice(0, -1), {
    width: room.width,
    largest: (window.height < lowWindow ? 96 : 124) * scale,
    meaningHeight: 27 * scale,
    meaningGap,
    ring: Number.POSITIVE_INFINITY,
  });
  const last = lines.at(-1);
  if (last === undefined) return { layouts: [], tops: [], least: 0 };
  const sentence = (height: number) =>
    layOutSentence({ ...last, firstRow, window, width: room.width, room: height });
  return {
    layouts: [...early, sentence(room.sentence)],
    tops: [...early.map(({ height }) => Math.max(0, (room.whole - height) / 2)), 0],
    least: sentence(0).height,
  };
}

interface SentenceOptions {
  readonly syllables: readonly LineSyllable[];
  readonly meanings: readonly number[];
  readonly firstRow: number | undefined;
  readonly window: StageWindow;
  readonly width: number;
  readonly room: number;
}

/** The finished sentence at the size and in the places that the stage of its phrase gives it. */
function layOutSentence({
  syllables,
  meanings,
  firstRow,
  window,
  width,
  room,
}: SentenceOptions): StepLayout {
  const { scale } = window;
  const { largest, largestInTwoRows } = largestWords(window);
  const below = { widths: meanings, gap: meaningGap, height: 32 * scale };
  const { rows, gap, height } = fitLine({
    syllables,
    width,
    room,
    largest: largest * scale,
    largestInTwoRows: largestInTwoRows * scale,
    smallest: 40 * scale,
    firstRow,
    ...(meanings.length > 0 && { meanings: below }),
  });
  let y = 0;
  let said = 0;
  const words = rows.flatMap(({ from, to, size, places }, row) => {
    const part = syllables.slice(from, to);
    const count = spokenWords(part).length;
    const widths = meanings.slice(said, said + count);
    said += count;
    let x = 0;
    const own = { widths, gap: meaningGap };
    const isTight = widthWithMeanings(part, size.word, own) > width;
    const shared = isTight ? places : undefined;
    const placed = (shared?.advances ?? wordAdvances(part, size.word, own)).map(
      (advance, index): PlacedWord => {
        const meaningLeft = shared?.lefts[index];
        const place = { x, y, row, size, meaningTop: size.rowHeight + 10 * scale, meaningLeft };
        x += advance;
        return place;
      },
    );
    y += size.rowHeight + (meanings.length > 0 ? below.height : 0) + gap;
    return placed;
  });
  return { words, word: rows[0]?.size.word ?? 0, rows: rows.length, height };
}

const lowWindow = 790;
const meaningGap = 14;

function isSameRoom(last: Room | undefined, next: Room): boolean {
  return last?.width === next.width && last.whole === next.whole && last.sentence === next.sentence;
}
