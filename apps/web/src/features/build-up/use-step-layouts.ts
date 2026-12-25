import { layOutSteps, type StepLayout } from "@streetthai/ui";
import { useCallback, useLayoutEffect, useMemo, useState, type RefObject } from "react";
import type { BuildUpWords } from "./step-words.ts";

export interface StepLayouts {
  readonly layouts: readonly StepLayout[];
  /** How far from the top of the screen the line of each step starts, in px. */
  readonly tops: readonly number[];
  /** How far under the middle of its free part of the screen each line stands, in px. */
  readonly lowered: readonly number[];
  /** How much of that part is free under each line, in px. */
  readonly under: readonly number[];
  /** Whether the screen is small, so words and meanings start from a smaller size. */
  readonly isSmall: boolean;
  /** The meanings to measure, and where their widths go. */
  readonly meanings: MeaningRuler;
}

export interface MeaningRuler {
  readonly texts: readonly string[];
  readonly onWidths: (widths: readonly number[]) => void;
}

/**
 * Lays out every step for the phone it stands on. All steps are measured at once, each with its own title
 * and the replies of the last one, so a finger can move the words to a step that is not open yet.
 */
export function useStepLayouts(
  screen: RefObject<HTMLElement | null>,
  { steps }: BuildUpWords,
  firstRow: number | undefined,
): StepLayouts {
  const [stage, setStage] = useState<Stage>(typicalStage);
  const texts = useMemo(
    () => [...new Set(steps.flatMap(({ words }) => words.map(({ meaning }) => meaning)))],
    [steps],
  );
  const [widths, setWidths] = useState<readonly number[]>([]);
  const onWidths = useCallback((next: readonly number[]) => {
    setWidths((last) => (isNear(last, next) ? last : next));
  }, []);

  useLayoutEffect(() => {
    const element = screen.current;
    if (element === null) return;
    const measure = () => {
      const next = measureStage(element);
      if (next !== undefined) setStage((last) => (isSameStage(last, next) ? last : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const part of element.querySelectorAll(measuredParts)) observer.observe(part);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [screen, steps]);

  const layouts = useMemo(() => {
    const lines = steps.map(({ words, hasMeanings }, index) => ({
      syllables: words.flatMap(({ syllables }) => syllables),
      meanings: hasMeanings
        ? words.map(
            ({ meaning }) => widths[texts.indexOf(meaning)] ?? meaning.length * typicalLetter,
          )
        : [],
      firstRow: index === steps.length - 1 ? firstRow : undefined,
      room: (stage.free[index] ?? typicalFree) - 2 * space,
    }));
    return layOutSteps(lines, {
      width: stage.width,
      largest: stage.isSmall ? 104 : 128,
      meaningHeight: stage.meaningHeight,
      meaningGap,
    });
  }, [firstRow, stage, steps, texts, widths]);

  const places = useMemo(
    () =>
      layouts.map(({ height, word }, index) => {
        const free = stage.free[index] ?? typicalFree;
        const above = (free - height) / 2;
        const top = Math.max(
          Math.min(space, above),
          Math.min(above + word * optical, free - height - space),
        );
        return {
          top: (stage.areas[index] ?? 0) + top,
          lowered: top - above,
          under: free - top - height,
        };
      }),
    [layouts, stage],
  );
  const tops = useMemo(() => places.map(({ top }) => top), [places]);
  const lowered = places.map((place) => place.lowered);
  const under = places.map((place) => place.under);

  return { layouts, tops, lowered, under, isSmall: stage.isSmall, meanings: { texts, onWidths } };
}

/** What stands around the words, with what each step has for them. In px. */
interface Stage {
  readonly width: number;
  readonly isSmall: boolean;
  readonly meaningHeight: number;
  /** The height that is left for the line of each step, and where that part of the screen starts. */
  readonly free: readonly number[];
  readonly areas: readonly number[];
}

const typicalFree = 594;
const typicalStage: Stage = {
  width: 342,
  isSmall: false,
  meaningHeight: 20,
  free: [],
  areas: [],
};
const typicalLetter = 7.5;
const meaningGap = 9;
/** The least space over and under the line, in px. */
const space = 24;
/** Letters look higher than they stand, so a line moves down by this share of its word size. */
const optical = 0.075;

const measuredParts =
  'main, [data-slot="step-area"], [data-title], [data-slot="step-replies"], [data-slot="screen-footer"]';

function measureStage(screen: HTMLElement): Stage | undefined {
  const area = screen.querySelector<HTMLElement>('[data-slot="step-area"]');
  if (area === null) return undefined;
  const titles = [...screen.querySelectorAll<HTMLElement>("[data-title]")];
  const open = titles.findIndex((title) => title.ariaHidden !== "true");
  const heights = titles.map(({ offsetHeight }) => offsetHeight);
  const replies = screen.querySelector<HTMLElement>('[data-slot="step-replies"]');
  const last = titles.length - 1;
  const besides = (step: number) =>
    (heights[step] ?? 0) + (step === last ? (replies?.offsetHeight ?? 0) : 0);
  const [whole, part] = [screen.getBoundingClientRect(), area.getBoundingClientRect()];
  const around = whole.height - part.height - besides(open);
  const ruler = screen.querySelector<HTMLElement>('[data-slot="text-ruler"] > *');
  return {
    width: area.clientWidth,
    isSmall: window.innerWidth < 380 || window.innerHeight < 800,
    meaningHeight: ruler?.offsetHeight ?? typicalStage.meaningHeight,
    free: heights.map((_height, step) => Math.max(0, window.innerHeight - around - besides(step))),
    areas: heights.map((height) => part.top - whole.top - (heights[open] ?? 0) + height),
  };
}

function isSameStage(one: Stage, other: Stage): boolean {
  return (
    one.isSmall === other.isSmall &&
    isNear([one.width, one.meaningHeight], [other.width, other.meaningHeight]) &&
    isNear(one.free, other.free) &&
    isNear(one.areas, other.areas)
  );
}

function isNear(one: readonly number[], other: readonly number[]): boolean {
  return (
    one.length === other.length &&
    one.every((value, index) => Math.abs(value - (other[index] ?? 0)) < 0.5)
  );
}
