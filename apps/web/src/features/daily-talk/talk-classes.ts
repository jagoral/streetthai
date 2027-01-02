/** `stairs` is in front of the Learner's own door, and `door` is the door of somebody else. */
export type TalkPlaceName = "desk" | "stairs" | "stall" | "ride" | "door";

/** The light tint of each place, for the element that carries the page. */
export const groundClassNames = {
  desk: "[--background:var(--talk-desk)]",
  stairs: "[--background:var(--talk-stairs)]",
  stall: "[--background:var(--talk-stall)]",
  ride: "[--background:var(--talk-ride)]",
  door: "[--background:var(--talk-door)]",
} as const satisfies Readonly<Record<TalkPlaceName, string>>;

/** A deep blue night for a page or a picture, also in the dark theme, whose own black would look frightening here. */
export const nightClassName =
  "dark [--background:var(--talk-night)]! [--card:var(--talk-night-card)]! [--muted:var(--talk-night-raised)]!";

/** Large words grow half as much as the text of the phone, as the phone does it itself. */
export const questionType =
  "text-[calc(14px+0.875rem)]/[calc(17px+1.0625rem)] font-medium tracking-[-0.02em] compact:text-[calc(12.5px+0.78125rem)]/[calc(15.5px+0.96875rem)]";

export const lineType =
  "text-[calc(17px+1.0625rem)]/[calc(20px+1.25rem)] font-medium tracking-[-0.022em] compact:text-[calc(15px+0.9375rem)]/[calc(18px+1.125rem)]";

export const heardType =
  "text-[calc(11.5px+0.71875rem)]/[calc(14.5px+0.90625rem)] font-medium tracking-[-0.015em]";

/** The edge of an answer, which stands out from every ground by 3 to 1. */
export const answerEdge = "shadow-[inset_0_0_0_1.5px_var(--answer-edge)]";

export const softLift = "shadow-[0_1px_5px_#112d4e1f] dark:shadow-none";

/** How long the camera takes from one view to the next. */
export const cameraTime = "duration-420 ease-[cubic-bezier(0.77,0,0.175,1)]";
