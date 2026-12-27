import { sentenceStarts, type PhraseLine, type VendorLine } from "@streetthai/content";
import { useLayoutEffect, useMemo, useState, type RefObject } from "react";
import {
  fitCardLine,
  type CardFit,
  type CardMeanings,
  type CardRoom,
  type CardTitle,
} from "./card-fit.ts";

export interface MeasuredCardFit extends CardFit {
  /** The height of the player that stays at the bottom, in px. */
  readonly playerHeight: number;
  /** Whether a page of steps is taller than the screen, so that it scrolls. */
  readonly isTall: boolean;
}

/**
 * Measures what the rest of the card leaves for its large line, and fits the line into it. The answer does
 * not depend on the size that is drawn, so it is there in one step, before the card is painted. `body` has
 * the parts of the card as children, and the one with `data-slot="card-strokes"` is what gets the rest. The one
 * with `data-slot="card-answer"` shares the free room, so only what stands in it counts.
 */
export function useCardFit(
  body: RefObject<HTMLElement | null>,
  line: PhraseLine | VendorLine,
  meanings?: CardMeanings,
  slack = 0,
): MeasuredCardFit {
  const [room, setRoom] = useState(usualRoom);
  const sentences = useMemo(() => sentenceStarts(line), [line]);

  useLayoutEffect(() => {
    const element = body.current;
    const main = element?.closest("main");
    if (!element || !main) return;
    const measure = () => {
      const next = roomIn(element, main);
      setRoom((last) => (isSame(last, { ...last, ...next }) ? last : { ...last, ...next }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const part of [main, playerOf(main), element, ...element.children]) {
      if (part !== null) observer.observe(part);
    }
    return () => observer.disconnect();
  });

  return useMemo(
    () => ({
      ...fitCardLine(line.syllables, { ...room, slack, air }, meanings, sentences),
      playerHeight: room.player,
      isTall: room.isTall,
    }),
    [line, room, meanings, sentences, slack],
  );
}

interface MeasuredRoom extends CardRoom {
  readonly player: number;
  readonly isTall: boolean;
}

/** The room on a usual phone, for the page from the server. */
const usualRoom: MeasuredRoom = {
  width: 342,
  heights: { large: 270, small: 300 },
  player: 140,
  isTall: false,
};

/** The space above and below the strokes, in px. */
const around = { large: 42, small: 18 } as const satisfies Record<CardTitle, number>;

/** What is left of that beside the padding of the strokes, in px. */
const air = { large: 14, small: 2 } as const satisfies Record<CardTitle, number>;

/** A page of steps has no strokes to fit, so it says only whether it is too tall. */
function roomIn(body: HTMLElement, main: HTMLElement): Partial<MeasuredRoom> {
  const strokes = body.querySelector<HTMLElement>(':scope > [data-slot="card-strokes"]');
  const header = main.querySelector<HTMLElement>(":scope > header");
  const player = playerOf(main)?.offsetHeight ?? 0;
  const top = Number.parseFloat(getComputedStyle(main).paddingTop) + (header?.offsetHeight ?? 0);
  const zoom = main.getBoundingClientRect().width / main.offsetWidth;
  const screen = window.innerHeight / zoom - top - player;
  if (strokes === null) return { player, isTall: heightBeside(body) > screen + 1 };
  if (strokes.clientWidth === 0) return {};
  const shown = body.dataset["heading"];
  const leftWith = (title: CardTitle) => {
    body.dataset["heading"] = title;
    return Math.floor(screen - heightBeside(body, strokes) - around[title]);
  };
  const heights = { large: leftWith("large"), small: leftWith("small") };
  body.dataset["heading"] = shown;
  return { width: strokes.clientWidth, heights, player, isTall: false };
}

/** The height of everything in the card but the strokes, with its margins. */
function heightBeside(body: HTMLElement, strokes?: HTMLElement): number {
  let total = 0;
  for (const child of body.children) {
    const isShared = child.matches('[data-slot="card-answer"]');
    const part = isShared ? child.firstElementChild : child;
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
    one.isTall === other.isTall &&
    one.heights.large === other.heights.large &&
    one.heights.small === other.heights.small
  );
}
