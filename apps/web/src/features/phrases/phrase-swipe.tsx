import type { PhraseCard } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { useRef, type PointerEvent, type ReactNode } from "react";
import { asTitle } from "../../lib/as-title.ts";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import { listSearch, type PhraseListName } from "../saved/list-search.ts";

/** The phrases beside the open one in the list. `undefined` at an end, and before a locked phrase. */
export interface PhraseNeighbours {
  readonly previous: PhraseCard | undefined;
  readonly next: PhraseCard | undefined;
}

export interface PhraseSwipeProps {
  neighbours: PhraseNeighbours;
  /** The list that the neighbours stand in, unless it is Phrases. */
  list?: PhraseListName | undefined;
  onOpen: (card: PhraseCard) => void;
  /** Hears that a swipe goes on to a neighbour, before that one opens. */
  onLeave?: () => void;
  /** Draws a neighbour while it slides in. */
  drawn: (card: PhraseCard) => ReactNode;
  children: ReactNode;
}

/**
 * Slides from one phrase to the next under a finger, while the header and Play stay in their places. A
 * far drag or a quick flick opens the neighbour, anything less springs back, and at an end the phrase
 * gives way only a little. The ball keeps its own drag. A keyboard and a screen reader have two links.
 */
export function PhraseSwipe({
  neighbours,
  list,
  onOpen,
  onLeave,
  drawn,
  children,
}: PhraseSwipeProps) {
  const { previous, next } = neighbours;
  const track = useRef<HTMLDivElement>(null);
  const swipe = useRef<Swipe | undefined>(undefined);
  const opening = useRef(false);

  function begin(event: PointerEvent<HTMLDivElement>) {
    const { target, clientX: x, clientY: y, timeStamp: at } = event;
    const onBall = target instanceof Element && target.closest('[data-slot="ball-handle"]');
    if (!event.isPrimary || onBall || opening.current) return;
    swipe.current = { x, y, last: x, at, speed: 0, moves: false };
  }

  function follow(event: PointerEvent<HTMLDivElement>) {
    const { current } = swipe;
    const { currentTarget: element, clientX: x, clientY: y, timeStamp: at } = event;
    if (current === undefined || !event.isPrimary) return;
    if (!current.moves) {
      const across = Math.abs(x - current.x);
      if (across < slack || across < Math.abs(y - current.y)) return;
      current.moves = true;
      current.x = x - shiftOf(element);
      for (const animation of element.getAnimations()) animation.cancel();
      element.setPointerCapture(event.pointerId);
    }
    current.speed = (x - current.last) / Math.max(1, at - current.at);
    current.last = x;
    current.at = at;
    const by = x - current.x;
    const isEnd = (by > 0 ? previous : next) === undefined;
    element.style.transform = `translateX(${isEnd ? by * endGive : by}px)`;
  }

  function finish(event: PointerEvent<HTMLDivElement>) {
    const { current } = swipe;
    const { currentTarget: element, clientX: x, timeStamp: at } = event;
    swipe.current = undefined;
    if (current?.moves !== true) return;
    const by = x - current.x;
    const card = by > 0 ? previous : next;
    const speed = at - current.at > pause ? 0 : current.speed;
    const isFar = Math.abs(by) > element.clientWidth * farShare;
    const isFlick = Math.abs(speed) > flickSpeed;
    const goesOn = isFlick ? speed * by > 0 : isFar;
    if (card === undefined || !goesOn || event.type !== "pointerup") {
      void slide(element, 0);
      return;
    }
    opening.current = true;
    onLeave?.();
    void slide(element, Math.sign(by) * element.clientWidth).then(() => {
      if (track.current !== null) onOpen(card);
    });
  }

  return (
    <div className="flex flex-1 flex-col overflow-x-clip">
      <div
        ref={track}
        data-slot="phrase-swipe"
        onPointerDown={begin}
        onPointerMove={follow}
        onPointerUp={finish}
        onPointerCancel={finish}
        className="relative flex flex-1 touch-pan-y flex-col"
      >
        {previous !== undefined && (
          <div
            inert
            aria-hidden="true"
            className="absolute inset-y-0 right-full flex w-full flex-col"
          >
            {drawn(previous)}
          </div>
        )}
        {children}
        {next !== undefined && (
          <div
            inert
            aria-hidden="true"
            className="absolute inset-y-0 left-full flex w-full flex-col"
          >
            {drawn(next)}
          </div>
        )}
      </div>
      <NeighbourLink label="Previous phrase" card={previous} list={list} />
      <NeighbourLink label="Next phrase" card={next} list={list} />
    </div>
  );
}

interface NeighbourLinkProps {
  label: string;
  card: PhraseCard | undefined;
  list: PhraseListName | undefined;
}

/** Out of sight until it has the focus. */
function NeighbourLink({ label, card, list }: NeighbourLinkProps) {
  if (card === undefined) return null;
  return (
    <Link
      to="/phrases/$id"
      params={{ id: card.id }}
      search={listSearch(list)}
      replace
      className="sr-only rounded-full bg-card text-ui-sm focus:not-sr-only focus:mx-6 focus:flex focus:min-h-11 focus:items-center focus:px-4"
    >
      {label}: {asTitle(card.meaning)}
    </Link>
  );
}

interface Swipe {
  /** Where the finger would be with the phrase in its place. */
  x: number;
  readonly y: number;
  last: number;
  at: number;
  /** In px per ms, to the right. */
  speed: number;
  /** Whether the finger went across, and not up or down. */
  moves: boolean;
}

/** How far, in px, a finger may tremble before it swipes. */
const slack = 10;
const farShare = 0.35;
const flickSpeed = 0.35;
/** After this many ms without a move, a finger that lets go does not flick. */
const pause = 80;
const endGive = 0.2;
const slideTime = 260;

function shiftOf(element: HTMLElement): number {
  return new DOMMatrixReadOnly(getComputedStyle(element).transform).m41;
}

async function slide(element: HTMLElement, to: number): Promise<void> {
  const from = shiftOf(element);
  element.style.transform = to === 0 ? "" : `translateX(${to}px)`;
  if (prefersReducedMotion()) return;
  const frames = [from, to].map((x) => ({ transform: `translateX(${x}px)` }));
  const easing = "cubic-bezier(0.23, 1, 0.32, 1)";
  await element.animate(frames, { duration: slideTime, easing }).finished.catch(() => {});
}
