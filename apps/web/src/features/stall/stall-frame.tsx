import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { iconButtonClassName } from "../../components/action-class.ts";
import { CloseIcon } from "../../components/close-icon.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { cn } from "../../lib/utils.ts";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { useStageKeys, type StageKeys } from "../../stage/stage-keys.ts";
import { unlessDoubleTap } from "../answer-drill/missed-answers.tsx";
import { DishPicture } from "../food/dish-picture.tsx";
import { StallPicture } from "./stall-picture.tsx";
import { pillLook, quietLook } from "../price-drill/price-question-screen.tsx";

export interface StallFrameProps {
  /** How many of the lines were said, and of how many. Nothing before and after the talk. */
  count?: StallCount | undefined;
  /** The dish whose picture stands over the page: the drink that the Learner ordered. A low page has no room for it. */
  picture?: string | undefined;
  /** The drinks on the stall, whose picture stands over the page in place of a drink. */
  stall?: readonly string[] | undefined;
  isWide: boolean;
  /** What the keys do on this page. Escape always leaves. */
  keys?: StageKeys;
  onLeave: () => void;
  /** What was just said. */
  children: ReactNode;
  /** The next move. */
  next: ReactNode;
}

export interface StallCount {
  /** The line that the talk is at, from 1. */
  readonly line: number;
  /** How many lines the Learner has said, which are filled. */
  readonly said: number;
  readonly total: number;
}

const noKeys: StageKeys = {};

/** A page of the talk at the drinks stall: what was just said stands over the next move. */
export function StallFrame({
  count,
  picture,
  stall,
  isWide,
  keys = noKeys,
  onLeave,
  children,
  next,
}: StallFrameProps) {
  useStageKeys({ ...keys, Escape: onLeave });
  return (
    <ScreenFrame
      slot="stall-talk"
      className="@container [@media(height<39rem)]:pb-[max(12px,env(safe-area-inset-bottom,0px))]"
      headerClassName="px-3"
      header={
        <>
          <button
            type="button"
            aria-label="Leave"
            onClick={onLeave}
            className={iconButtonClassName}
          >
            <CloseIcon className="size-5.5" />
          </button>
          {count !== undefined && <Dashes {...count} />}
        </>
      }
    >
      <div
        className={cn(
          "@container mx-auto flex w-full flex-1 flex-col gap-5 [@media(height<39rem)]:gap-1",
          isWide
            ? "max-w-190 px-6 pb-7 [@media(height<39rem)]:pb-4"
            : "px-6 @max-[15rem]:px-3 [@media(height<39rem)]:px-5",
        )}
      >
        <section className="flex flex-1 flex-col justify-center [@media(height<39rem)]:justify-start">
          {picture !== undefined && (
            <DishPicture
              slug={picture}
              className="mb-4 -ml-2 size-28 max-[374px]:size-28 lg:mb-1 lg:size-20 [@media(height<46rem)]:hidden"
            />
          )}
          {stall !== undefined && (
            <StallPicture
              drinks={stall}
              className="mb-4 size-44 rounded-3xl lg:mb-3 lg:size-32 @max-[16rem]:hidden [@media(height<46rem)]:hidden"
            />
          )}
          {children}
        </section>
        <section className="flex shrink-0 flex-col">{next}</section>
      </div>
    </ScreenFrame>
  );
}

export interface StallHeadingProps {
  /** Who speaks, or where the Learner is. */
  over: string;
  /** Whether the recording is a preview. */
  isPreview?: boolean;
  children: string;
}

/** The title of a page. It takes the focus when the page opens, so that a screen reader begins there. */
export function StallHeading({ over, isPreview = false, children }: StallHeadingProps) {
  const heading = useOpenedHere();
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-muted-foreground">
        <p className="text-ui-md">{over}</p>
        <p className="text-ui-sm">{isPreview && "AI voice"}</p>
      </div>
      <h1
        ref={heading}
        tabIndex={-1}
        className="text-[1.6875rem] leading-[1.22] font-medium tracking-[-0.02em] text-balance outline-none [@media(height<39rem)]:text-[1.375rem] lg:text-[2.125rem]"
      >
        {children}
      </h1>
    </>
  );
}

/** What the Learner wants, or has to do, over the controls for it. */
export function StallGoal({ takesFocus = false, children }: StallGoalProps) {
  const goal = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (takesFocus) goal.current?.focus({ preventScroll: true });
  }, [takesFocus]);
  return (
    <p
      ref={goal}
      tabIndex={-1}
      className="pb-1 outline-none text-ui-lead-lg font-medium text-balance [@media(height<39rem)]:text-ui-lead"
    >
      {children}
    </p>
  );
}

export interface StallGoalProps {
  /** Whether the button that had the focus made way for the controls under this. */
  takesFocus?: boolean;
  children: ReactNode;
}

export interface StallButtonProps {
  onClick: () => void;
  /** Leaves the strongest fill to something else. */
  isQuiet?: boolean;
  isWide: boolean;
  children: string;
}

/** The button that leads on, which Enter presses too. The second tap of a double tap belongs to the page before. */
export function StallButton({ onClick, isQuiet = false, isWide, children }: StallButtonProps) {
  return (
    <button
      type="button"
      onClick={unlessDoubleTap(onClick)}
      className={cn(
        isQuiet ? cn(quietLook, "bg-card") : pillLook,
        "mt-1.5 w-full gap-2.5 [@media(height<39rem)]:min-h-12.5",
      )}
    >
      {children}
      {isWide && <KeyHint>Enter</KeyHint>}
    </button>
  );
}

/** Whether the page has to give up space, as on the lowest phones. The same screens as `height < 39rem`. */
export function isLowScreen(): boolean {
  return window.matchMedia("(height < 39rem)").matches;
}

function useOpenedHere(): RefObject<HTMLHeadingElement | null> {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, []);
  return heading;
}

function Dashes({ line, said, total }: StallCount) {
  return (
    <p className="flex min-w-0 gap-1.5 pr-3 @max-[12rem]:gap-0.5">
      <span className="sr-only">
        Line {line} of {total}
      </span>
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={cn(
            "h-1 w-3.5 min-w-1 shrink rounded-full",
            index < said ? "bg-foreground" : "bg-stroke-link",
          )}
        />
      ))}
    </p>
  );
}
