import { eachFrame, type TalkClock } from "../daily-talk/talk-clock.ts";

/** What moves in a picture that the page already has. It knows where each part is, and never touches the page. */
export interface PartsScene {
  advance(ms: number): void;
  /** Nothing moves, and nothing is still to come. */
  readonly isStill: boolean;
  /** Every part that can move, by its `data-part`. */
  parts(): ReadonlyMap<string, PartNow>;
}

export interface PartNow {
  /** As the attribute of SVG. Missing for a part that only comes and goes. */
  readonly transform?: string;
  /** Its outline, for water. */
  readonly path?: string;
  /** From 0 to 1. Missing for a part that is always there. */
  readonly seen?: number;
}

export interface PlayOnceOptions {
  /** Holds the drawing. Its parts come into the page a moment after it, and nothing begins before that. */
  within: Element;
  /** Finds the element around the parts. */
  thing: string;
  scene: PartsScene;
  /** In ms from the moment in which the parts are there. */
  wait: number;
  clock: TalkClock;
  /** Nothing moves any more. It isn't told when something else ended it. */
  onOver?: (() => void) | undefined;
}

/** Plays a scene in the parts of a drawing, and stops asking for frames after it. Gives back what ends it earlier. */
export function playOnce({
  within,
  thing,
  scene,
  wait,
  clock,
  onOver,
}: PlayOnceOptions): () => void {
  let parts: ReadonlyMap<string, Element> | undefined;
  let left = wait;
  let last = clock.now();
  const stop = eachFrame(clock, () => {
    const now = clock.now();
    const passed = Math.min(longestFrame, now - last);
    last = now;
    parts ??= partsIn(within.querySelector(thing));
    if (parts === undefined) return;
    left -= passed;
    if (left > 0) return;
    scene.advance(passed);
    drawParts(parts, scene.parts());
    if (!scene.isStill) return;
    stop();
    onOver?.();
  });
  return stop;
}

const longestFrame = 50;

function partsIn(thing: Element | null): ReadonlyMap<string, Element> | undefined {
  if (thing === null) return undefined;
  const parts = [...thing.querySelectorAll("[data-part]")];
  return new Map(parts.map((part) => [part.getAttribute("data-part") ?? "", part]));
}

function drawParts(parts: ReadonlyMap<string, Element>, now: ReadonlyMap<string, PartNow>): void {
  for (const [name, { transform, path, seen }] of now) {
    const part = parts.get(name);
    if (transform !== undefined) part?.setAttribute("transform", transform);
    if (path !== undefined) part?.setAttribute("d", path);
    if (seen !== undefined) part?.setAttribute("opacity", seen.toFixed(2));
  }
}
