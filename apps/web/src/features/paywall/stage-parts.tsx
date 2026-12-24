import type { ReactNode, Ref } from "react";
import type { StageWindow } from "../../stage/stage-window.ts";
import { cn } from "../../lib/utils.ts";

/** One length for each window width: from 1024, 1200, 1400 and 1800 frame px. */
export type ByWindow = readonly [number, number, number, number];

export function forWindow({ width }: StageWindow, sizes: ByWindow): number {
  return sizes[width < 1200 ? 0 : width < 1400 ? 1 : width < 1800 ? 2 : 3];
}

/** Whether a window is too small for the full height of the Pass screens. */
export function isCompact({ width, height }: StageWindow): boolean {
  return width < 1200 || height < 700;
}

/** A length in frame px that grows with the browser's font size. */
export function rem(size: number): string {
  return `${size / 16}rem`;
}

export interface StageGapProps {
  /** In frame px. */
  size: number;
}

/** Empty height between two parts of a stage, where it depends on the window's height too. */
export function StageGap({ size }: StageGapProps) {
  return <div className="shrink-0" style={{ height: rem(size) }} />;
}

export interface StageTitleProps {
  ref?: Ref<HTMLHeadingElement>;
  children: ReactNode;
}

/** The title of a stage that has no large words. */
export function StageTitle({ ref, children }: StageTitleProps) {
  return (
    <h2
      ref={ref}
      tabIndex={ref === undefined ? undefined : -1}
      className="shrink-0 text-ui-title leading-11.5 font-medium wrap-anywhere outline-none"
    >
      {children}
    </h2>
  );
}

export interface StageButtonProps {
  onClick: () => void;
  className?: string;
  children: ReactNode;
}

/** The one filled button of a stage, on its left line. */
export function StageButton({ onClick, className, children }: StageButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex min-h-15 shrink-0 items-center justify-center self-start rounded-full bg-primary px-6 text-ui-lead font-medium text-primary-foreground transition-[scale] duration-120 ease-settle select-none active:scale-98 motion-reduce:active:scale-100",
        className,
      )}
    >
      {children}
    </button>
  );
}
