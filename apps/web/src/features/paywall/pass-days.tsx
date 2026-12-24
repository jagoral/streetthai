import type { ReactNode, Ref } from "react";
import { formatCalendarDate, remainingCalendarDays } from "../../billing/use-entitlement.ts";
import { cn } from "../../lib/utils.ts";
import { headingTop, stageWidth } from "../../stage/stage-frame.tsx";
import { useStageWindow } from "../../stage/stage-window.ts";
import { DayLine } from "./day-line.tsx";
import { doesNotRenew } from "./paywall-words.tsx";
import { StageGap, StageTitle, forWindow, rem } from "./stage-parts.tsx";

export interface PassDaysProps {
  title: string;
  /** Takes the focus when the page is news, such as a Pass that has just turned on. */
  titleRef?: Ref<HTMLHeadingElement>;
  activeUntil: Date;
  now: Date;
  note?: string;
  /** The Pass has just turned on: the ball runs along the days and fills them. */
  isNew?: boolean;
  /** Fits a page with more under the days: the space before `children` follows the window, and a low window has less of all. */
  isTight?: boolean;
  /** What stands under the days, such as a button. */
  children: ReactNode;
}

/** An active Pass on a desktop stage: how many days it has left, one mark for each 10, and its end. */
export function PassDays({
  title,
  titleRef,
  activeUntil,
  now,
  note = doesNotRenew,
  isNew = false,
  isTight = false,
  children,
}: PassDaysProps) {
  const window = useStageWindow();
  const daysLeft = remainingCalendarDays(activeUntil, now);
  const isLow = window.height < 700;
  const share = isTight && isLow ? 0.7 : 1;
  return (
    <>
      <StageGap size={headingTop(window)} />
      <StageTitle {...(titleRef === undefined ? {} : { ref: titleRef })}>{title}</StageTitle>
      <StageGap size={forWindow(window, isNew ? [14, 18, 24, 32] : [12, 10, 16, 20]) * share} />
      <p
        className="flex shrink-0 items-baseline"
        style={numberStyle(isLow ? 136 : forWindow(window, [160, 176, 224, 280]))}
      >
        <DayNumber>{daysLeft}</DayNumber>{" "}
        <span className="text-[1.75rem] leading-8.5 tracking-[-0.02em] text-muted-foreground roomy:text-[2.125rem] roomy:leading-10 grand:text-[2.5rem] grand:leading-11">
          {daysLeft === 1 ? "day" : "days"} left
        </span>
      </p>
      <StageGap size={forWindow(window, [20, 22, 28, 36]) * (isLow ? 0.7 : 1)} />
      <DayLine
        days={daysLeft}
        width={stageWidth(window)}
        mark={window.width >= 1800 ? 30 : 22}
        fills={isNew}
      />
      <StageGap size={forWindow(window, isNew ? [20, 22, 28, 32] : [20, 20, 26, 32]) * share} />
      <p className="shrink-0 text-ui-xl font-medium">Until {formatCalendarDate(activeUntil)}</p>
      <p
        className={cn(
          "mt-0.5 shrink-0 text-ui-lead text-muted-foreground",
          !isNew && "grand:text-[1.25rem] grand:leading-7",
        )}
      >
        {note}
      </p>
      <StageGap size={isTight ? forWindow(window, [22, 24, 28, 32]) * share : 28} />
      {children}
    </>
  );
}

export interface PassNoticeProps {
  children: ReactNode;
}

/** A plain line where a button would stand, such as why a Pass cannot be extended. */
export function PassNotice({ children }: PassNoticeProps) {
  return (
    <p className="flex shrink-0 items-center gap-2.5 text-ui-lead font-medium">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-5.5 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5.5M12 7.75v.01" />
      </svg>
      {children}
    </p>
  );
}

export interface DayNumberProps {
  children: number;
}

/** The large number of days. Its size and its place come from `numberStyle` on the row around it. */
export function DayNumber({ children }: DayNumberProps) {
  return (
    <span className="text-(length:--number) leading-[0.86] font-medium tracking-[-0.05em]">
      {children}
    </span>
  );
}

/** The row of a `DayNumber` of `size` frame px. The number hangs left so that it looks aligned. */
export function numberStyle(size: number) {
  return {
    "--number": rem(size),
    gap: rem(Math.round(size * 0.1)),
    marginLeft: rem(-Math.round(size * 0.05)),
  };
}
