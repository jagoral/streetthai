import { useLayoutEffect, useRef, type RefObject } from "react";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";

/**
 * Moves the lines of a card when another one becomes large. A reply comes from below and the learner's own
 * line from above, while the old one leaves the same way. The rows, the player and a title that says the
 * same stay where they are. Call the returned function just before the change.
 */
export function useLineChange(
  body: RefObject<HTMLElement | null>,
  reply: number | undefined,
): (next: number | undefined) => void {
  const last = useRef(reply);

  useLayoutEffect(() => {
    const element = body.current;
    const [was, is] = [placeOf(last.current), placeOf(reply)];
    last.current = reply;
    if (element === null || was === is) return;
    const side = is > was ? 1 : -1;
    const isOtherSpeaker = was === ownPlace || is === ownPlace;
    const own = is === ownPlace ? element.querySelector(ownStepsSlot) : null;
    const parts = [isOtherSpeaker ? headSlot : titleSlot, strokesSlot];
    for (const part of own === null ? parts.map((slot) => element.querySelector(slot)) : [own]) {
      enter(part, comesFrom * side);
    }
    if (was === ownPlace) enter(element.querySelector(ownSlot), goesTo);
  }, [body, reply]);

  return (next) => {
    const element = body.current;
    if (element === null || prefersReducedMotion()) return;
    for (const old of element.querySelectorAll(leavingSlot)) old.remove();
    const side = placeOf(next) > placeOf(reply) ? 1 : -1;
    const isOtherSpeaker = next === undefined || reply === undefined;
    const own = reply === undefined ? element.querySelector(ownStepsSlot) : null;
    const slots = [isOtherSpeaker ? headSlot : titleSlot, strokesSlot];
    const parts = own === null ? slots.map((slot) => element.querySelector(slot)) : [own];
    for (const part of parts) leave(element, part, side);
  };
}

const ownPlace = -1;
const headSlot = '[data-slot="card-head"]';
const titleSlot = `${headSlot} :is(h1, h2)`;
const ownStepsSlot = '[data-slot="card-own"]';
const strokesSlot = '[data-slot="card-strokes"]';
const ownSlot = '[data-slot="own-row"]';
const leavingSlot = '[data-slot="leaving"]';

/** In px. */
const comesFrom = 24;
const goesTo = 14;

function placeOf(reply: number | undefined): number {
  return reply ?? ownPlace;
}

function enter(part: Element | null, from: number): void {
  if (part === null) return;
  if (prefersReducedMotion()) {
    part.animate({ opacity: [0, 1] }, { duration: 120 });
    return;
  }
  part.animate(
    { transform: [`translateY(${from}px)`, "none"] },
    { duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
  );
  part.animate(
    { opacity: [0, 1] },
    { duration: 180, delay: 50, easing: "ease-out", fill: "backwards" },
  );
}

/** Lets a copy of what stood there leave, from the place and the strength that it has now. */
function leave(body: HTMLElement, part: Element | null, side: 1 | -1): void {
  const copy = part?.cloneNode(true);
  if (!(part instanceof HTMLElement) || !(copy instanceof HTMLElement)) return;
  const [from, box] = [part.getBoundingClientRect(), body.getBoundingClientRect()];
  const zoom = box.width / body.offsetWidth;
  copy.dataset["slot"] = "leaving";
  copy.setAttribute("aria-hidden", "true");
  copy.inert = true;
  for (const named of copy.querySelectorAll("[data-tune]")) named.removeAttribute("data-tune");
  Object.assign(copy.style, {
    position: "absolute",
    margin: "0",
    pointerEvents: "none",
    left: `${(from.left - box.left) / zoom}px`,
    top: `${(from.top - box.top) / zoom}px`,
    width: `${from.width / zoom}px`,
    height: `${from.height / zoom}px`,
  });
  body.append(copy);
  copy
    .animate(
      {
        opacity: [getComputedStyle(part).opacity, "0"],
        transform: ["none", `translateY(${-goesTo * side}px)`],
      },
      { duration: 90, easing: "ease-out", fill: "forwards" },
    )
    .finished.catch(() => {})
    .finally(() => copy.remove());
}
