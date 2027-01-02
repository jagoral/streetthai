import type { LineWord } from "@streetthai/content";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { SpelledLine } from "../../components/spelled-line.tsx";
import { cn } from "../../lib/utils.ts";
import {
  groundClassNames,
  heardType,
  lineType,
  nightClassName,
  questionType,
  type TalkPlaceName,
} from "./talk-classes.ts";

export interface TalkScreenProps {
  /** Whose place it is. It gives the page a light tint in the light theme. Without it the page is plain. */
  ground?: TalkPlaceName | undefined;
  /** The page is a deep blue night in both themes, because the power is out in the street. */
  isNight?: boolean;
  /** What the whole page does as it opens: two small jumps, a knock at the door, the way into the dark, or the picture that comes out of it. */
  moves?: "thump" | "knock" | "goes-dark" | "comes-up";
  /** From top to bottom a `Place`, a `TalkGround` and a `TalkFoot`, or a `SaidPage` instead of the last two. */
  children: ReactNode;
}

/**
 * One screen of a talk, as high as the phone. The foot never moves, the picture gives way first when there is much to
 * read, and then the middle scrolls. On a laptop the picture stands on the left over the full height.
 */
export function TalkScreen({ ground, isNight = false, moves, children }: TalkScreenProps) {
  return (
    <main
      data-slot="talk-screen"
      data-ground={ground}
      data-moves={moves}
      className={cn(
        "flex h-dvh flex-col overflow-hidden bg-background text-foreground compact:[--talk-largest-in-rows:25]",
        "lg:grid lg:grid-cols-[minmax(0,740fr)_minmax(0,700fr)] lg:grid-rows-[minmax(0,1fr)_auto] lg:*:data-[slot=place]:row-span-2",
        ground !== undefined && groundClassNames[ground],
        isNight && nightClassName,
      )}
    >
      {children}
    </main>
  );
}

export interface TalkGroundProps {
  /** What the Learner hears: a `SpeakerCard`. It lies over the lower edge of the picture. */
  card?: ReactNode;
  /**
   * The name of what stands here, another one also after "Help". The words then fade in, and the card stays as it is.
   */
  screen?: string;
  /** What the Learner says or decides. */
  children: ReactNode;
}

/** The middle of a talk. What was heard stands on the card, and what the Learner says stands under it. */
export function TalkGround({ card, screen, children }: TalkGroundProps) {
  const hasCard = Boolean(card);
  return (
    <ScrollingMiddle
      screen={screen}
      className={cn(
        "z-10 lg:mx-auto lg:w-full lg:max-w-125",
        hasCard && "-mt-11.5 compact:-mt-9.5 lg:mt-0",
      )}
      scrollerClassName={cn(hasCard && "pt-4 lg:pt-16")}
    >
      {hasCard && <div className="shrink-0 lg:mt-auto">{card}</div>}
      <div
        key={screen}
        data-slot="talk-ground"
        className={cn(
          "my-auto flex shrink-0 animate-meaning-in flex-col [animation-duration:160ms] gap-2.5 px-6 pt-5 pb-4 compact:gap-2 compact:pt-3 compact:pb-3",
          hasCard && "lg:mt-0 lg:pt-8",
        )}
      >
        {children}
      </div>
    </ScrollingMiddle>
  );
}

export interface ScrollingMiddleProps {
  /** The name of what stands here. Another one looks anew whether words are hidden. */
  screen?: string | undefined;
  className?: string;
  scrollerClassName?: string;
  children: ReactNode;
}

/** The part of a screen that scrolls when it has to. While words are out of sight below, an arrow says so and brings them. */
export function ScrollingMiddle({
  screen,
  className,
  scrollerClassName,
  children,
}: ScrollingMiddleProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const hasMore = useHasMore(scroller, screen);
  return (
    <div className={cn("relative flex min-h-0 flex-1 basis-auto flex-col", className)}>
      <div
        ref={scroller}
        data-slot="talk-middle"
        data-ride-scroller=""
        className={cn(
          "relative flex min-h-0 flex-1 basis-auto flex-col overflow-x-hidden overflow-y-auto overscroll-contain",
          hasMore
            ? "[mask-image:linear-gradient(to_top,transparent_12px,black_60px)]"
            : "[mask-image:linear-gradient(to_top,transparent,black_12px)]",
          scrollerClassName,
        )}
      >
        {children}
      </div>
      {hasMore && (
        <button
          type="button"
          data-slot="more-below"
          aria-label="Show more"
          onClick={() => {
            const { current } = scroller;
            current?.scrollBy({ top: current.clientHeight * 0.8 });
          }}
          className="absolute right-4 bottom-0 flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground touch-control"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none">
            <path
              d="M12 5v13M6.5 12.5 12 18l5.5-5.5"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}
    </div>
  );
}

/** Whether words are out of sight below, as with very large text. A place that is kept free for later doesn't count. */
function useHasMore(scroller: RefObject<HTMLElement | null>, screen: string | undefined): boolean {
  const [hasMore, setHasMore] = useState(false);
  useEffect(() => {
    const { current: middle } = scroller;
    if (middle === null) return;
    const look = () => setHasMore(hidesWords(middle));
    const sizes = new ResizeObserver(look);
    for (const one of [middle, ...middle.children]) sizes.observe(one);
    middle.addEventListener("scroll", look, { passive: true });
    return () => {
      sizes.disconnect();
      middle.removeEventListener("scroll", look);
    };
  }, [screen, scroller]);
  return hasMore;
}

function hidesWords(middle: HTMLElement): boolean {
  if (middle.scrollHeight <= middle.clientHeight) return false;
  const edge = middle.getBoundingClientRect().bottom + edgeOfLetters;
  return [...middle.querySelectorAll("h1, p, li, button")].some(
    (one) =>
      one.getBoundingClientRect().bottom > edge &&
      one.checkVisibility({ visibilityProperty: true }),
  );
}

/** The empty part under the letters of a last row, which may be cut. */
const edgeOfLetters = 6;

export interface GroundTextProps {
  /** A sentence before the large one, such as "Tell her:" or what happens in the street. */
  over?: ReactNode;
  /** `line` is what the Learner says, and `question` everything else. */
  size: "line" | "question";
  /** What stands at the end of the line, such as Play. */
  beside?: ReactNode;
  /** Stands here instead for now. The large words keep their place, so nothing moves when they come. */
  before?: string | undefined;
  children: string;
}

/** The large words of a screen, which are its title. */
export function GroundText({ over, size, beside, before, children }: GroundTextProps) {
  const isLong = children.length > mostLettersInLargeLine;
  return (
    <div>
      {over !== undefined && (
        <p tabIndex={-1} className="text-ui-lead text-balance text-muted-foreground outline-none">
          {over}
        </p>
      )}
      <div
        className={cn(
          "flex flex-wrap items-center gap-x-3 gap-y-2",
          over !== undefined && "pt-1.5",
        )}
      >
        <h1
          tabIndex={-1}
          className={cn(
            "min-w-0 flex-1 basis-[7.5rem] text-balance outline-none",
            size === "question" ? questionType : isLong ? heardType : lineType,
          )}
        >
          {before === undefined ? (
            children
          ) : (
            <span className="grid *:col-start-1 *:row-start-1">
              <span className="invisible">{children}</span>
              <span>{before}</span>
            </span>
          )}
        </h1>
        {beside}
      </div>
    </div>
  );
}

export interface ThaiWordProps {
  word: LineWord;
}

/** A word by sound within a sentence, in the colours of its tones. */
export function ThaiWord({ word }: ThaiWordProps) {
  return (
    <span className="font-sound text-[1.04em]/none font-semibold whitespace-nowrap">
      <SpelledLine syllables={word.syllables} />
    </span>
  );
}

const mostLettersInLargeLine = 24;
