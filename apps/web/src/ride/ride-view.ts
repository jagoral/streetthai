import type { SyllableMoment } from "@streetthai/content";
import { tones, toneStrokePoint, type Tone } from "@streetthai/ui";
import type { Point } from "./ball-route.ts";

/** The elements a ride draws on. They are read on every frame, so any of them may move or resize. */
export interface RideStage {
  readonly phrase: () => HTMLElement | null;
  readonly ball: () => HTMLElement | null;
  /** The Play button. Without one the ball shrinks away at the end. */
  readonly home: () => HTMLElement | null;
}

/** A place for the ball: its centre and its width. */
export interface Spot extends Point {
  readonly width: number;
}

/** The stage as it stands on one frame, in px of the phrase before any zoom. */
export interface RideView {
  readonly home: Spot | undefined;
  /** The `y` below the last row. */
  readonly below: number;
  /** The ball's place on a syllable's stroke. */
  on(index: number, progress: number): Spot;
  sameRow(index: number, other: number): boolean;
  /** A point of the screen, such as a finger, in the px of the phrase. */
  toPhrase(screen: Point): Point;
  /** The place on the strokes nearest to a point: first its row, then the stroke over or under it. */
  nearest(point: Point): SyllableMoment | undefined;
  /** How visible the ball is, from 0 to 1. */
  fade(opacity: number): void;
  place(spot: Spot, stretchX: number, stretchY: number): void;
  /** Draws each stroke's filled part. `undefined` leaves the stroke empty. */
  fill(pathOf: (index: number) => string | undefined): void;
  /**
   * Scrolls when a syllable's row is out of sight or under the dock or the tab bar: the nearest
   * `[data-ride-scroller]` around the phrase, else the page. Nothing scrolls inside `[data-ride-still]`,
   * where the screen itself moves its list.
   */
  showRow(index: number, glide: boolean): void;
}

/** Measures the stage. `undefined` while the phrase is not on the screen. */
export function viewOf(stage: RideStage): RideView | undefined {
  const phrase = stage.phrase();
  const ball = stage.ball();
  if (phrase === null || ball === null) return undefined;
  const box = phrase.getBoundingClientRect();
  const zoom = box.width / Number.parseFloat(getComputedStyle(phrase).width);
  if (!(zoom > 0)) return undefined;
  const syllables = [...phrase.querySelectorAll<HTMLElement>("[data-tone]")].filter(
    (syllable) => syllable.closest(asideSelector) === null,
  );
  const ballWidth = Number.parseFloat(getComputedStyle(ball).width);
  const play = stage.home();
  const local = (x: number, y: number): Point => ({
    x: (x - box.left) / zoom,
    y: (y - box.top) / zoom,
  });

  return {
    home: play === null ? undefined : centreOf(play, local, zoom),
    below: box.height / zoom,
    on(index, progress) {
      const syllable = syllables[index];
      const stroke = syllable?.querySelector(strokeSelector);
      const tone = toneOf(syllable);
      if (stroke === undefined || stroke === null || tone === undefined) {
        return { x: 0, y: 0, width: 0 };
      }
      const { left, top, width, height } = stroke.getBoundingClientRect();
      const { x, y } = toneStrokePoint(tone, progress);
      return { ...local(left + x * width, top + y * height), width: ballWidth };
    },
    toPhrase: ({ x, y }) => local(x, y),
    nearest({ x, y }) {
      const strokes = syllables.map((syllable, index) => {
        const line = syllable.querySelector(strokeSelector)?.getBoundingClientRect();
        const { x: left, y: top } = local(line?.left ?? 0, line?.top ?? 0);
        const width = (line?.width ?? 0) / zoom;
        const besides = Math.max(left - x, x - left - width, 0);
        const middle = top + (line?.height ?? 0) / zoom / 2;
        return { index, left, width, besides, away: Math.abs(y - middle) };
      });
      const row = Math.min(...strokes.map(({ away }) => away));
      const [nearest] = strokes
        .filter(({ away }) => away < row + 1)
        .toSorted((one, other) => one.besides - other.besides);
      if (nearest === undefined || nearest.width === 0) return undefined;
      const progress = Math.min(1, Math.max(0, (x - nearest.left) / nearest.width));
      return { index: nearest.index, progress };
    },
    fade(opacity) {
      ball.style.opacity = opacity === 1 ? "" : `${opacity}`;
    },
    sameRow(index, other) {
      const row = rowOf(syllables[index]);
      if (row !== undefined) return row === rowOf(syllables[other]);
      const top = syllables[index]?.getBoundingClientRect().top;
      const otherTop = syllables[other]?.getBoundingClientRect().top;
      return top !== undefined && otherTop !== undefined && Math.abs(top - otherTop) < 1;
    },
    place({ x, y, width }, stretchX, stretchY) {
      const scale = width / ballWidth;
      const corner = `${x - ballWidth / 2}px, ${y - ballWidth / 2}px`;
      ball.style.transform = `translate(${corner}) scale(${scale * stretchX}, ${scale * stretchY})`;
    },
    fill(pathOf) {
      for (const [index, syllable] of syllables.entries()) {
        const path = syllable.querySelector(fillSelector);
        const drawn = pathOf(index);
        if (path === null || path.getAttribute("d") === (drawn ?? null)) continue;
        if (drawn === undefined) path.removeAttribute("d");
        else path.setAttribute("d", drawn);
      }
    },
    showRow(index, glide) {
      const row = syllables[index]?.getBoundingClientRect();
      if (row === undefined || phrase.closest(stillSelector) !== null) return;
      const dock = play?.closest(dockSelector)?.getBoundingClientRect().top;
      const scroller = phrase.closest(scrollerSelector);
      const seen = scroller?.getBoundingClientRect() ?? {
        top: 0,
        bottom: window.innerHeight - pageScrollPaddingBottom() * zoom,
      };
      const under = Math.min(
        row.bottom - Math.min(dock ?? seen.bottom, seen.bottom),
        row.top - seen.top,
      );
      const by = row.top < seen.top ? row.top - seen.top : Math.max(0, under);
      if (by !== 0) {
        (scroller ?? window).scrollBy({ top: by, behavior: glide ? "smooth" : "auto" });
      }
    },
  };
}

const strokeSelector = '[data-slot="tone-stroke"]';
const fillSelector = '[data-slot="tone-fill"]';
/** Words that are not part of the line that is said, such as one that fades out. */
const asideSelector = "[data-aside]";
const scrollerSelector = "[data-ride-scroller]";
const stillSelector = "[data-ride-still]";
const dockSelector = '[data-slot="screen-footer"]';

function pageScrollPaddingBottom(): number {
  const { scrollPaddingBottom } = getComputedStyle(document.documentElement);
  return Number.parseFloat(scrollPaddingBottom) || 0;
}

/** The row that a moving line says a syllable is in. Its place on the screen may still be another one. */
function rowOf(syllable: HTMLElement | undefined): string | undefined {
  return syllable?.closest<HTMLElement>("[data-row]")?.dataset["row"];
}

function centreOf(
  element: HTMLElement,
  local: (x: number, y: number) => Point,
  zoom: number,
): Spot {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { ...local(left + width / 2, top + height / 2), width: width / zoom };
}

function toneOf(syllable: HTMLElement | undefined): Tone | undefined {
  return tones.find((tone) => tone === syllable?.dataset["tone"]);
}
