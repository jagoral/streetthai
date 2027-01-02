/** Presses a button for a finger that has already been on it for `ms`, as if the page heard of it only now. */
export function pressHeld(button: Element, press: PointerEvent, ms: number): void {
  const late = new PointerEvent(press.type, press);
  timesHeld.set(late, ms);
  button.dispatchEvent(late);
}

/** How long the finger of a press has been there, in ms. */
export function timeHeld(press: PointerEvent): number {
  return timesHeld.get(press) ?? 0;
}

const timesHeld = new WeakMap<PointerEvent, number>();
