import type { Syllable } from "@streetthai/content";
import { useLayoutEffect, useMemo, useState, type RefObject } from "react";
import { fitCardLine, type CardFit, type CardRoom, type CardTitle } from "./card-fit.ts";

export interface MeasuredCardFit extends CardFit {
  /** The height of the player that stays at the bottom, in px. */
  readonly playerHeight: number;
}

/**
 * Measures what the rest of the card leaves for its large line, and fits the line into it. The answer does
 * not depend on the size that is drawn, so it is there in one step, before the card is painted. `body` has
 * the parts of the card as children, and the one with `data-slot="card-strokes"` is what gets the rest.
 */
export function useCardFit(
  body: RefObject<HTMLElement | null>,
  syllables: readonly Syllable[],
): MeasuredCardFit {
  const [room, setRoom] = useState(usualRoom);

  useLayoutEffect(() => {
    const element = body.current;
    const main = element?.closest("main");
    if (!element || !main) return;
    const measure = () => {
      const next = roomIn(element, main);
      setRoom((last) => (next === undefined || isSame(last, next) ? last : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const part of [main, playerOf(main), element, ...element.children]) {
      if (part !== null) observer.observe(part);
    }
    return () => observer.disconnect();
  });

  return useMemo(
    () => ({ ...fitCardLine(syllables, room), playerHeight: room.player }),
    [syllables, room],
  );
}

interface MeasuredRoom extends CardRoom {
  readonly player: number;
}

/** The room on a usual phone, for the page from the server. */
const usualRoom: MeasuredRoom = { width: 342, heights: { large: 270, small: 300 }, player: 140 };

/** The space above and below the strokes, in px. */
const around = { large: 42, small: 22 } as const satisfies Record<CardTitle, number>;

function roomIn(body: HTMLElement, main: HTMLElement): MeasuredRoom | undefined {
  const strokes = body.querySelector<HTMLElement>(':scope > [data-slot="card-strokes"]');
  if (strokes === null || strokes.clientWidth === 0) return undefined;
  const header = main.querySelector<HTMLElement>(":scope > header");
  const player = playerOf(main)?.offsetHeight ?? 0;
  const top = Number.parseFloat(getComputedStyle(main).paddingTop) + (header?.offsetHeight ?? 0);
  const zoom = main.getBoundingClientRect().width / main.offsetWidth;
  const screen = window.innerHeight / zoom - top - player;
  const shown = body.dataset["title"];
  const leftWith = (title: CardTitle) => {
    body.dataset["title"] = title;
    return Math.floor(screen - heightBeside(strokes) - around[title]);
  };
  const heights = { large: leftWith("large"), small: leftWith("small") };
  body.dataset["title"] = shown;
  return { width: strokes.clientWidth, heights, player };
}

/** The height of everything in the card but the strokes, with its margins. */
function heightBeside(strokes: HTMLElement): number {
  let total = 0;
  for (const part of strokes.parentElement?.children ?? []) {
    if (!(part instanceof HTMLElement) || part === strokes) continue;
    const { position, marginTop, marginBottom } = getComputedStyle(part);
    if (position === "absolute" || position === "sticky") continue;
    total += part.offsetHeight + Number.parseFloat(marginTop) + Number.parseFloat(marginBottom);
  }
  return total;
}

function playerOf(main: HTMLElement): HTMLElement | null {
  return main.querySelector<HTMLElement>(':scope > [data-slot="screen-footer"]');
}

function isSame(one: MeasuredRoom, other: MeasuredRoom): boolean {
  return (
    one.width === other.width &&
    one.player === other.player &&
    one.heights.large === other.heights.large &&
    one.heights.small === other.heights.small
  );
}
