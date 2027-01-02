import type { PhraseCard } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import { asTitle } from "../../lib/as-title.ts";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import { listSearch, type PhraseListName } from "../saved/list-search.ts";

/** The phrases beside the open one in the list. `undefined` at an end, and before a locked phrase. */
export interface PhraseNeighbours {
  readonly previous: PhraseCard | undefined;
  readonly next: PhraseCard | undefined;
}

/** What else moves the phrase, as the button beside Play does. */
export interface PhraseSwipeHand {
  /** Slides on to the next phrase. A slide that still runs ends at once, and the one after it follows. */
  goOn(): void;
}

export interface PhraseSwipeProps {
  /** The open phrase. Another one takes its place without a new swipe. */
  id: string;
  neighbours: PhraseNeighbours;
  /** The list that the neighbours stand in, unless it is Phrases. */
  list?: PhraseListName | undefined;
  hand?: Ref<PhraseSwipeHand>;
  /** Whether a keyboard has a link to the phrase before, on a page whose own keys lead on through a Topic. */
  hasLink?: boolean;
  onOpen: (card: PhraseCard) => void;
  /** Hears that the phrase goes on to a neighbour, before that one opens. */
  onLeave?: () => void;
  /** Draws a neighbour while it slides in. */
  drawn: (card: PhraseCard) => ReactNode;
  children: ReactNode;
}

/**
 * Slides from one phrase to the next under a finger, while the header and Play stay in their places. A
 * far drag or a quick flick opens the neighbour, anything less springs back, and at an end the phrase
 * gives way only a little. A finger on the screen ends a running slide at once, so the next tap or swipe
 * already belongs to the new phrase. The ball keeps its own drag, and the edges of the screen belong to
 * the browser. A keyboard and a screen reader have a link to the phrase before.
 */
export function PhraseSwipe({
  id,
  neighbours,
  list,
  hand,
  hasLink = true,
  onOpen,
  onLeave,
  drawn,
  children,
}: PhraseSwipeProps) {
  const { previous, next } = neighbours;
  const track = useRef<HTMLDivElement>(null);
  const swipe = useRef<Swipe | undefined>(undefined);
  const slide = useRef<Animation | undefined>(undefined);
  const opening = useRef(false);
  /** Whether the key right of Play was pressed again before the next phrase was open. */
  const goesOnAgain = useRef(false);
  /** Whether the link to the phrase before was used, which is gone on the first phrase. */
  const wentBack = useRef(false);
  const backLink = useRef<HTMLAnchorElement>(null);

  useLayoutEffect(() => {
    opening.current = false;
    slide.current = undefined;
  }, [id]);

  useLayoutEffect(() => {
    if (opening.current || !goesOnAgain.current) return;
    goesOnAgain.current = false;
    if (next !== undefined) leave(next, -1, 0);
  });

  const isFirst = previous === undefined;
  useLayoutEffect(() => {
    if (wentBack.current && isFirst) track.current?.querySelector("h1")?.focus();
    else if (wentBack.current) backLink.current?.scrollIntoView({ block: "nearest" });
    wentBack.current = false;
  }, [id, isFirst]);

  useImperativeHandle(hand, () => ({
    goOn() {
      if (opening.current) {
        goesOnAgain.current = true;
        slide.current?.finish();
      } else if (next !== undefined) leave(next, -1, 0);
    },
  }));

  function begin(event: PointerEvent<HTMLDivElement>) {
    const { target, clientX: x, clientY: y, timeStamp: at } = event;
    const onBall = target instanceof Element && target.closest('[data-slot="ball-handle"]');
    const atEdge = x < edge || x > window.innerWidth - edge;
    if (!event.isPrimary || onBall || atEdge) return;
    swipe.current = { x, y, last: x, at, speed: 0, moves: false };
  }

  function follow(event: PointerEvent<HTMLDivElement>) {
    const { current } = swipe;
    const { currentTarget: box, clientX: x, clientY: y, timeStamp: at } = event;
    const element = track.current;
    if (current === undefined || element === null || !event.isPrimary || opening.current) return;
    if (!current.moves) {
      const across = Math.abs(x - current.x);
      if (across < slack || across < Math.abs(y - current.y)) return;
      current.moves = true;
      current.x = x - shiftOf(element);
      for (const animation of element.getAnimations()) animation.cancel();
      box.setPointerCapture(event.pointerId);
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
    const { clientX: x, timeStamp: at } = event;
    const element = track.current;
    swipe.current = undefined;
    if (current?.moves !== true || element === null) return;
    const by = x - current.x;
    const card = by > 0 ? previous : next;
    const speed = at - current.at > pause ? 0 : current.speed;
    const isFar = Math.abs(by) > element.clientWidth * farShare;
    const isFlick = Math.abs(speed) > flickSpeed;
    const goesOn = isFlick ? speed * by > 0 : isFar;
    if (card === undefined || !goesOn || event.type !== "pointerup") spring(element, 0, speed);
    else leave(card, by > 0 ? 1 : -1, speed);
  }

  function leave(card: PhraseCard, side: 1 | -1, speed: number) {
    const element = track.current;
    if (element === null) return;
    opening.current = true;
    onLeave?.();
    const running = spring(element, side * element.clientWidth, speed);
    slide.current = running;
    const open = () => {
      if (track.current === element) onOpen(card);
    };
    if (running === undefined) {
      open();
      return;
    }
    const end = () => running.finish();
    window.addEventListener("pointerdown", end, { capture: true, once: true });
    running.addEventListener("finish", () => {
      window.removeEventListener("pointerdown", end, { capture: true });
      open();
    });
  }

  return (
    <div
      onPointerDown={begin}
      onPointerMove={follow}
      onPointerUp={finish}
      onPointerCancel={finish}
      className="flex flex-1 touch-pan-y flex-col overflow-x-clip"
    >
      <div
        key={id}
        ref={track}
        data-slot="phrase-swipe"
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
      {hasLink && previous !== undefined && (
        <Link
          ref={backLink}
          to="/phrases/$id"
          params={{ id: previous.id }}
          search={listSearch(list)}
          replace
          resetScroll={false}
          onClick={() => {
            wentBack.current = true;
          }}
          className="sr-only scroll-mb-56 rounded-full bg-card text-ui-sm focus:not-sr-only focus:mx-6 focus:flex focus:min-h-11 focus:items-center focus:px-4"
        >
          Previous phrase: {asTitle(previous.meaning)}
        </Link>
      )}
    </div>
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
/** How far, in px, the swipe from the side that goes back in the browser reaches into the page. */
const edge = 24;
const farShare = 0.35;
const flickSpeed = 0.35;
/** After this many ms without a move, a finger that lets go does not flick. */
const pause = 80;
const endGive = 0.2;
const slideTime = 360;
/** How fast the spring of the slide pulls, in 1 per ms: a response of 0.3 s. It never swings over. */
const pull = (2 * Math.PI) / 300;

function shiftOf(element: HTMLElement): number {
  return new DOMMatrixReadOnly(getComputedStyle(element).transform).m41;
}

/**
 * Lets the phrase go to its place from where it is, with the speed of the finger in px per ms. With
 * reduced motion it is there at once, and nothing runs.
 */
function spring(element: HTMLElement, to: number, speed: number): Animation | undefined {
  const from = shiftOf(element);
  element.style.transform = to === 0 ? "" : `translateX(${to}px)`;
  if (prefersReducedMotion() || from === to) return undefined;
  const way = from - to;
  const start = way > 0 ? Math.max(speed, -pull * way) : Math.min(speed, -pull * way);
  const steps = Array.from({ length: slideSteps + 1 }, (_step, index) => {
    const time = (slideTime * index) / slideSteps;
    const left = (way + (start + pull * way) * time) * Math.exp(-pull * time);
    return { transform: `translateX(${index === slideSteps ? to : to + left}px)` };
  });
  return element.animate(steps, { duration: slideTime, easing: "linear" });
}

const slideSteps = 24;
