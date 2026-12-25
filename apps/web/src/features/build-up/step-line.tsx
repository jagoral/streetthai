import { stepSize, toneStrokePath, tones, type StepLayout } from "@streetthai/ui";
import { useLayoutEffect, useRef, type RefObject } from "react";
import { useVoiced } from "../../components/device-marks.tsx";
import { ToneSyllable, RidingBall, type ToneGaps } from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import type { BuildUpRun } from "./build-up-run.ts";
import { createStepGlide, type GlideStep, type StepGlide, type WordLook } from "./step-glide.ts";
import type { BuildUpWords } from "./step-words.ts";
import type { FrameOrder } from "../../ride/frame-order.ts";

export interface StepLineProps {
  words: BuildUpWords;
  layouts: readonly StepLayout[];
  /** How far from the top of `root` the line of each step starts, in px. */
  tops: readonly number[];
  /** The screen around the line. Everything in it with `data-title` or `data-arrives` moves with the words. */
  root: RefObject<HTMLElement | null>;
  run: BuildUpRun;
  ride: BallRide | undefined;
  frames: FrameOrder;
  /** Where the screen puts the glide, for a finger to take it. */
  hand?: RefObject<StepHand | null>;
  onStill: () => void;
  /** The type of the meanings of a step. */
  meaningClassOf: (step: number) => string;
}

/** What a finger does with the words. */
export interface StepHand {
  drag(by: number, time: number): void;
  /** Lets the words go back to where they were. */
  letGo(): void;
}

/**
 * The words of a Build-up. Every word of every step is in the page from the start and keeps its element, so
 * a known word glides to its next place and only a new one arrives. React places the words of a step. The
 * way there is written to the elements frame by frame.
 */
export function StepLine({
  words,
  layouts,
  tops,
  root,
  run,
  ride,
  frames,
  hand,
  onStill,
  meaningClassOf,
}: StepLineProps) {
  const { step } = run;
  const voiced = useVoiced();
  const own = useRef<HTMLDivElement>(null);
  const line = ride?.phrase ?? own;
  const mover = useRef<Mover | undefined>(undefined);
  const placed = words.words.map(({ id, forms }) => ({
    id,
    forms,
    ...placeOf(words, layouts, id, step),
  }));
  const layout = layouts[step];
  const isStill = run.words === "still";

  useLayoutEffect(() => {
    const created = createMover({
      glide: createStepGlide(
        glideSteps(words, layouts, tops),
        new Map(words.words.map(({ id, forms }) => [id, forms.length])),
        step,
      ),
      frames,
      isStill,
    });
    mover.current = created;
    return () => created.end();
  }, [words, frames]);

  useLayoutEffect(() => {
    mover.current?.glide.fit(glideSteps(words, layouts, tops));
  }, [words, layouts, tops]);

  useLayoutEffect(() => {
    mover.current?.go(step, frames.first.reduced() ? "at-once" : run.move.way);
  }, [run.move]);

  useLayoutEffect(() => {
    const top = tops[step] ?? 0;
    mover.current?.show({ line: line.current, root: root.current, tops, top, placed, onStill });
  });

  useLayoutEffect(() => {
    if (hand === undefined) return;
    hand.current = {
      drag: (by, time) => mover.current?.drag(by, time),
      letGo: () => mover.current?.go(step, "cancel"),
    };
  });

  return (
    <div
      {...voiced}
      ref={line}
      data-slot="step-line"
      data-ride={ride?.phase}
      className="relative w-full font-sound font-semibold transition-none **:data-tone:transition-none"
      style={{ height: layout?.height }}
    >
      {placed.map(({ id, forms, form, place, isHere, isFirst }) => (
        <span
          key={id}
          data-slot="step-word"
          data-row={place.row}
          data-aside={isHere ? undefined : ""}
          aria-hidden={!isHere}
          className="absolute origin-top-left whitespace-nowrap"
          style={{
            left: place.x,
            top: place.y,
            fontSize: place.size.word,
            lineHeight: `${place.size.wordLineHeight}px`,
            visibility: isHere ? undefined : "hidden",
          }}
        >
          {forms.map((syllables, index) => (
            <span
              key={index}
              data-slot="word-form"
              data-aside={index === form ? undefined : ""}
              aria-hidden={index !== form}
              className={cn("flex items-start", index > 0 && "absolute top-0 left-0")}
            >
              {syllables.map((syllable, at) => (
                <ToneSyllable
                  key={at}
                  syllable={syllable}
                  joinsPrevious={at > 0}
                  size={place.size}
                  gaps={stepGaps}
                  ride={ride === undefined || isStill ? ride : { ...ride, ...noRing }}
                  isFirst={isHere && isFirst && at === 0 && index === form}
                />
              ))}
            </span>
          ))}
        </span>
      ))}
      {words.steps.map(
        ({ words: said, hasMeanings }, index) =>
          hasMeanings && (
            <ul
              key={index}
              data-slot="step-meanings"
              data-step={index}
              aria-hidden={index !== step}
              className="absolute inset-x-0 top-0 list-none font-interface font-normal"
              style={{ visibility: index === step ? undefined : "hidden" }}
            >
              {said.map(({ id, meaning, isNew, isChanged }, at) => {
                const word = layouts[index]?.words[at];
                return (
                  <li
                    key={id}
                    className={cn(
                      "absolute whitespace-nowrap",
                      meaningClassOf(index),
                      isNew || isChanged ? "font-medium text-foreground" : "text-muted-foreground",
                    )}
                    style={{ left: word?.x, top: (word?.y ?? 0) + (word?.meaningTop ?? 0) }}
                  >
                    {meaning}
                  </li>
                );
              })}
            </ul>
          ),
      )}
      {ride !== undefined && layout?.words[0] !== undefined && (
        <RidingBall ride={ride} size={layout.words[0].size} />
      )}
    </div>
  );
}

/** The most that one frame moves the words, in ms, so that a slow phone does not skip a part of the way. */
const longestFrame = 34;
const noRing = { ballIsOut: true, handle: undefined };

const stepGaps: ToneGaps = { word: 0.42, join: 0.252 };

type StepPlace = StepLayout["words"][number];

interface PlacedWord {
  readonly id: number;
  readonly form: number;
  readonly place: StepPlace;
  readonly isHere: boolean;
  readonly isFirst: boolean;
}

/** Where a word stands in this step, or in the nearest step that has it, where it waits or fades out. */
function placeOf(
  { steps }: BuildUpWords,
  layouts: readonly StepLayout[],
  id: number,
  step: number,
): Omit<PlacedWord, "id"> {
  const found = steps
    .flatMap(({ words }, index) => {
      const at = words.findIndex((word) => word.id === id);
      const place = layouts[index]?.words[at];
      const form = words[at]?.form ?? 0;
      return place === undefined
        ? []
        : [{ form, place, isFirst: at === 0, away: Math.abs(index - step) }];
    })
    .toSorted((one, other) => one.away - other.away)[0];
  if (found === undefined) return { form: 0, place: nowhere, isHere: false, isFirst: false };
  return { form: found.form, place: found.place, isHere: found.away === 0, isFirst: found.isFirst };
}

const nowhere: StepPlace = { x: 0, y: 0, row: 0, size: stepSize(1), meaningTop: 0 };

function glideSteps(
  { steps }: BuildUpWords,
  layouts: readonly StepLayout[],
  tops: readonly number[],
): readonly GlideStep[] {
  return steps.map(({ words }, index) =>
    words.flatMap(({ id, form }, at) => {
      const place = layouts[index]?.words[at];
      if (place === undefined) return [];
      const { x, y, row, size } = place;
      return [
        {
          id,
          form,
          row,
          place: {
            x,
            y: y + (tops[index] ?? 0),
            word: size.word,
            rise: size.strokesTop / size.word,
            high: size.high / size.word,
          },
        },
      ];
    }),
  );
}

interface MoverOptions {
  readonly glide: StepGlide;
  readonly frames: FrameOrder;
  /** Whether the screen knows that the words stand still. If not, it hears it once they do. */
  readonly isStill: boolean;
}

/** What is on the page after a render. */
interface Shown {
  readonly line: HTMLElement | null;
  readonly root: HTMLElement | null;
  /** Where the line of each step starts, and where this one does, from the top of the root. */
  readonly tops: readonly number[];
  readonly top: number;
  readonly placed: readonly PlacedWord[];
  readonly onStill: () => void;
}

interface Mover {
  readonly glide: StepGlide;
  go: StepGlide["go"];
  drag: StepGlide["drag"];
  show(shown: Shown): void;
  end(): void;
}

/** Steps the glide on the frames and writes it to the page, until the words stand still. */
function createMover({ glide, frames, isStill }: MoverOptions): Mover {
  let shown: Shown | undefined;
  let last: number | undefined;
  let cancel: (() => void) | undefined;
  let wasStill = isStill;

  function draw(time: number): void {
    cancel = undefined;
    glide.advance(Math.min(longestFrame, time - (last ?? time)));
    last = time;
    write();
    if (glide.isStill) rest();
    else request();
  }

  function rest(): void {
    last = undefined;
    if (wasStill) return;
    wasStill = true;
    shown?.onStill();
  }

  function request(): void {
    wasStill = false;
    cancel ??= frames.first.nextFrame(draw);
  }

  function write(): void {
    if (shown !== undefined) writeGlide(glide, shown);
  }

  return {
    glide,
    go(step, way) {
      glide.go(step, way);
      wasStill = false;
    },
    drag(by, time) {
      glide.drag(by, time);
      request();
    },
    show(next) {
      shown = next;
      write();
      if (!glide.isStill) request();
      else if (cancel === undefined) rest();
    },
    end() {
      cancel?.();
    },
  };
}

function writeGlide(glide: StepGlide, { line, root, tops, top, placed }: Shown): void {
  if (line === null || root === null) return;
  const elements = line.querySelectorAll<HTMLElement>('[data-slot="step-word"]');
  for (const [index, { id, place }] of placed.entries()) {
    const element = elements[index];
    const look = glide.look(id);
    if (element === undefined || look === undefined) continue;
    writeWord(element, look, place, top);
  }
  for (const meanings of line.querySelectorAll<HTMLElement>('[data-slot="step-meanings"]')) {
    const step = Number(meanings.dataset["step"]);
    const by = (tops[step] ?? top) - top;
    meanings.style.transform = by === 0 ? "" : `translateY(${by}px)`;
    appear(meanings, glide.meanings(step));
  }
  for (const title of root.querySelectorAll<HTMLElement>("[data-title]")) {
    appear(title, settleCurve(glide.title(Number(title.dataset["title"]))));
  }
  for (const part of root.querySelectorAll<HTMLElement>("[data-arrives]")) {
    appear(part, glide.meanings(Number(part.dataset["arrives"])));
  }
}

function writeWord(element: HTMLElement, look: WordLook, place: StepPlace, top: number): void {
  const { size } = place;
  const [x, y] = [look.x - place.x, look.y - top - place.y];
  const scale = look.word / size.word;
  const isPlaced = x === 0 && y === 0 && scale === 1;
  element.style.transform = isPlaced ? "" : `translate(${x}px, ${y}px) scale(${scale})`;
  const [rise, high] = [
    (look.rise - size.strokesTop / size.word) * size.word,
    (look.high * size.word) / size.high,
  ];
  let isSeen = false;
  for (const [index, form] of [...element.children].entries()) {
    const seen = look.forms[index];
    if (seen === undefined) continue;
    isSeen ||= seen.letters > 0 || (seen.strokes > 0 && seen.drawn > 0);
    for (const letters of form.querySelectorAll<HTMLElement>('[data-slot="tone-syllable-text"]')) {
      letters.style.opacity = seen.letters === 1 ? "" : `${seen.letters}`;
      letters.style.transform = seen.lift === 0 ? "" : `translateY(${seen.lift}px)`;
    }
    const strokes = form.querySelectorAll<SVGSVGElement>('[data-slot="tone-stroke"]');
    for (const [at, stroke] of strokes.entries()) {
      const drawn = Math.min(1, Math.max(0, seen.drawn * strokes.length - at));
      stroke.style.opacity = drawn === 0 ? "0" : seen.strokes === 1 ? "" : `${seen.strokes}`;
      stroke.style.transformOrigin = "0 0";
      stroke.style.transform =
        Math.abs(rise) < 0.01 && Math.abs(high - 1) < 0.001
          ? ""
          : `translateY(${rise}px) scaleY(${high})`;
      drawStroke(stroke, drawn);
    }
  }
  element.style.visibility = isSeen ? "" : "hidden";
}

function drawStroke(stroke: SVGSVGElement, drawn: number): void {
  const name = stroke.closest<HTMLElement>("[data-tone]")?.dataset["tone"];
  const tone = tones.find((one) => one === name);
  const path = stroke.querySelector("path");
  if (tone === undefined || path === null) return;
  const next = toneStrokePath(tone, drawn);
  if (path.getAttribute("d") !== next) path.setAttribute("d", next);
}

function appear(element: HTMLElement, share: number): void {
  element.style.opacity = share === 1 ? "" : `${share}`;
  element.style.visibility = share === 0 ? "hidden" : "";
}

/** The curve of titles and buttons, near cubic-bezier(.23, 1, .32, 1). */
function settleCurve(share: number): number {
  return 1 - (1 - share) ** 4;
}
