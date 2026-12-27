import type { KeyboardEvent } from "react";

/** How far each arrow key moves the focus in a row of buttons. */
export const arrowSteps: ReadonlyMap<string, number> = new Map([
  ["ArrowDown", 1],
  ["ArrowRight", 1],
  ["ArrowUp", -1],
  ["ArrowLeft", -1],
]);

/** Moves the focus to another button of `place`, and from the last one on to the first. */
export function moveFocus(place: Element | null, step: number): void {
  const buttons = [...(place?.querySelectorAll("button") ?? [])];
  const from = buttons.findIndex((button) => button === document.activeElement);
  buttons[(from + step + buttons.length) % buttons.length]?.focus();
}

/** Give it to a group of buttons as `onKeyDown`: the arrows then move inside it, and the stage does not get them. */
export function moveWithArrows(event: KeyboardEvent): void {
  const step = arrowSteps.get(event.key);
  if (step === undefined || event.ctrlKey || event.altKey || event.metaKey) return;
  event.preventDefault();
  moveFocus(event.currentTarget, step);
}
