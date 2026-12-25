import type { LandingMotion } from "./landing-motion.ts";
import { distanceLeft, type Distance } from "./spring.ts";

/**
 * Moves the parts of the page from where they were seen to where they stand after a change.
 *
 * - `[data-glide]`, by name: glides, and takes its size along.
 * - `[data-leaves]`: fades out as a copy that nobody can press.
 */
export interface Glide {
  /** Call it while the page still shows the old state. */
  leave(page: HTMLElement): Departure;
  /** Call it once the page shows the new state, before it is painted. */
  arrive(page: HTMLElement, departure: Departure, options: ArriveOptions): void;
}

export interface Departure {
  readonly places: ReadonlyMap<string, Place>;
  readonly copies: readonly HTMLElement[];
}

export interface ArriveOptions {
  /** Holds the copies of what leaves. */
  readonly layer: HTMLElement;
  readonly duration: number;
  readonly fade: number;
  /** How far up a copy moves while it fades, in px. */
  readonly rise?: number;
  /** The name of a part that moves sideways at once and up only after 100 ms. */
  readonly sideFirst?: string | undefined;
}

export function createGlide(motion: LandingMotion): Glide {
  const running = new Map<string, Run>();

  function placeOf(element: HTMLElement): Place {
    const { left, top, width } = element.getBoundingClientRect();
    const { fontSize, width: own } = getComputedStyle(element);
    const letter = Number.parseFloat(fontSize);
    const scale = width / Number.parseFloat(own);
    const run = running.get(element.dataset["glide"] ?? "");
    return { left, top, letter: letter * scale, speed: run === undefined ? still : speedOf(run) };
  }

  return {
    leave(page) {
      const places = new Map(
        gliding(page).map((element) => [element.dataset["glide"] ?? "", placeOf(element)]),
      );
      const leaving = [...page.querySelectorAll<HTMLElement>(`[data-leaves]${notCopied}`)];
      return { places, copies: leaving.flatMap(copyOf) };
    },
    arrive(page, { places, copies }, { layer, duration, fade, sideFirst, rise = 0 }) {
      for (const { animation } of running.values()) animation.cancel();
      running.clear();
      const parts = gliding(page);
      const names = new Set(parts.map(({ dataset }) => dataset["glide"]));
      for (const copy of copies) {
        for (const part of copy.querySelectorAll<HTMLElement>("[data-glide]")) {
          if (names.has(part.dataset["glide"])) part.style.visibility = "hidden";
        }
        layer.append(copy);
        const gone = motion.animate(
          copy,
          [
            { opacity: 1, translate: "0 0" },
            { opacity: 0, translate: `0 ${-rise}px` },
          ],
          { duration: fade, fill: "forwards" },
        );
        const remove = () => copy.remove();
        gone.finished.then(remove, remove);
      }
      const moves = parts.flatMap((element) => {
        const name = element.dataset["glide"] ?? "";
        const from = places.get(name);
        return from === undefined ? [] : [{ element, name, from, to: placeOf(element) }];
      });
      for (const { element, name, from, to } of moves) {
        const path = pathOf(from, to, { duration, lift: name === sideFirst ? liftAfter : 0 });
        const animation = motion.animate(element, framesOf(path, duration), { duration });
        running.set(name, { animation, path });
      }
    },
  };
}

interface Place {
  readonly left: number;
  readonly top: number;
  /** How large its letters look, in px. */
  readonly letter: number;
  readonly speed: Speed;
}

interface Speed {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

interface Offset {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

interface Run {
  readonly animation: Animation;
  readonly path: (ms: number) => Offset;
}

const still: Speed = { x: 0, y: 0, scale: 0 };
const liftAfter = 100;

/** Leaves out the copies that still fade in the layer. */
const notCopied = ":not([inert] *)";
const frames = 32;

function gliding(page: HTMLElement): HTMLElement[] {
  return [...page.querySelectorAll<HTMLElement>(`[data-glide]${notCopied}`)].filter(
    ({ offsetWidth }) => offsetWidth > 0,
  );
}

function speedOf({ animation, path }: Run): Speed {
  if (animation.playState === "finished") return still;
  const ms = Number(animation.currentTime ?? 0);
  const [before, after] = [path(ms), path(ms + 1)];
  return { x: after.x - before.x, y: after.y - before.y, scale: after.scale - before.scale };
}

interface PathOptions {
  readonly duration: number;
  readonly lift: number;
}

function pathOf(from: Place, to: Place, { duration, lift }: PathOptions): Run["path"] {
  const part = (start: Distance, delay: number) => (ms: number) =>
    distanceLeft(start, { ms, delay, duration });
  const x = part({ left: from.left - to.left, speed: from.speed.x }, 0);
  const y = part({ left: from.top - to.top, speed: from.speed.y }, lift);
  const scale = part({ left: from.letter / to.letter - 1, speed: from.speed.scale }, 0);
  return (ms) => ({ x: x(ms), y: y(ms), scale: 1 + scale(ms) });
}

function framesOf(path: Run["path"], duration: number): Keyframe[] {
  return Array.from({ length: frames + 1 }, (_, frame) => {
    const { x, y, scale } = path((frame / frames) * duration);
    return {
      transformOrigin: "0 0",
      transform: `translate(${x}px, ${y}px) scale(${scale})`,
    };
  });
}

const moving = '[data-glide], [data-slot="tone-stroke"]';

/** Gives what moves inside the copy the place, size and strength that it has at this moment. */
function standAsSeen(element: HTMLElement, copy: HTMLElement): void {
  const parts = copy.querySelectorAll<HTMLElement | SVGElement>(moving);
  for (const [index, seen] of element.querySelectorAll(moving).entries()) {
    const { transform, transformOrigin, opacity, clipPath } = getComputedStyle(seen);
    const part = parts[index];
    if (part !== undefined)
      Object.assign(part.style, { transform, transformOrigin, opacity, clipPath });
  }
}

/** The element as it is seen, without a place in the page. */
function copyOf(element: HTMLElement): readonly HTMLElement[] {
  const { left, top, width } = element.getBoundingClientRect();
  if (width === 0) return [];
  const { font, color, letterSpacing } = getComputedStyle(element);
  const copy = element.cloneNode(true);
  if (!(copy instanceof HTMLElement)) return [];
  standAsSeen(element, copy);
  copy.removeAttribute("id");
  for (const named of copy.querySelectorAll("[id]")) named.removeAttribute("id");
  Object.assign(copy.style, {
    position: "absolute",
    left: `${left}px`,
    top: `${top}px`,
    width: `${element.offsetWidth + 1}px`,
    height: `${element.offsetHeight}px`,
    margin: "0",
    transformOrigin: "0 0",
    transform: `scale(${width / element.offsetWidth})`,
    font,
    color,
    letterSpacing,
  });
  return [copy];
}
