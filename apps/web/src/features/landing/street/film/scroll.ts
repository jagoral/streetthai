import { clamp } from "./numbers.ts";
import type { Places } from "./places.ts";
import { isNear, nextPlace, restingPlace } from "./resting.ts";
import type { Visitor } from "./visitor.ts";

export interface Scroll {
  rideTo(place: number, faster?: number): void;
  halt(): void;
  settleIn(milliseconds: number): void;
  readonly destination: number;
}

export interface ScrollOptions {
  readonly isStill: boolean;
  readonly visitor: Visitor;
  readonly signal: AbortSignal;
  getPlaces(): Places;
  isAsked(): boolean;
  isBusy(target: EventTarget | null): boolean;
  onScroll(scroll: number): void;
}

export function createScroll(options: ScrollOptions): Scroll {
  const { isStill, visitor, signal, getPlaces, isAsked, isBusy, onScroll } = options;
  let destination: number | undefined;
  let [trip, begun] = [0, 0];
  let quiet: ReturnType<typeof setTimeout> | undefined;
  let isPressed = false;
  let [way, last] = [0, window.scrollY];
  let [touchedAt, notBefore] = [Number.NEGATIVE_INFINITY, 0];
  const push = { sum: 0, at: 0 };

  function halt(): void {
    cancelAnimationFrame(trip);
    clearTimeout(quiet);
    destination = undefined;
  }

  function rideTo(place: number, faster = 1): void {
    halt();
    if (isStill || isNear(place, window.scrollY)) return jumpTo(place);
    const { paceAt, height } = getPlaces();
    const direction = Math.sign(place - window.scrollY);
    const usual = faster * (direction < 0 ? 1.45 : 1);
    let at = window.scrollY;
    let speed = 0.4 * height;
    let before: number | undefined;
    destination = place;
    begun = performance.now();
    const run = (time: number) => {
      const seconds = before === undefined ? 0.016 : clamp(time - before, 4, 50) / 1000;
      const left = Math.abs(place - at);
      before = time;
      speed += (paceAt(at) * usual - speed) * (1 - Math.exp(-seconds / 0.12));
      at += direction * Math.min(left, Math.min(speed, left * 5 + 16) * seconds);
      if (Math.abs(place - at) < 0.5) {
        destination = undefined;
        last = place;
        return jumpTo(place);
      }
      jumpTo(at);
      trip = requestAnimationFrame(run);
    };
    trip = requestAnimationFrame(run);
  }

  function settleIn(milliseconds: number): void {
    clearTimeout(quiet);
    const wait = Math.max(milliseconds, notBefore - performance.now());
    quiet = setTimeout(settle, wait);
  }

  function giveTime(milliseconds: number): void {
    notBefore = performance.now() + milliseconds;
    settleIn(milliseconds);
  }

  function settle(): void {
    clearTimeout(quiet);
    if (destination !== undefined || visitor.holdsBall || isPressed || isBusy(null)) return;
    if (isAsked()) return settleIn(180);
    const place = restingPlace({
      from: window.scrollY,
      places: getPlaces().marks,
      way,
      pushed: push.sum,
    });
    if (place !== undefined) rideTo(place);
  }

  function goByKey(event: KeyboardEvent): void {
    if (isBusy(event.target)) return;
    touchedAt = performance.now();
    const step = stepOf(event);
    const { marks } = getPlaces();
    const from = destination ?? window.scrollY;
    const free = marks.at(-1) ?? 0;
    if (step === 0) {
      if (destination !== undefined) halt();
      return giveTime(500);
    }
    if (from > free + 1.5 || (step > 0 && isNear(from, free))) return halt();
    event.preventDefault();
    if (event.repeat && destination !== undefined) return;
    const place = nextPlace({ from: from + step * 1.5, places: marks, way: step });
    if (place !== undefined) rideTo(place, 1.2);
  }

  const passive = { passive: true, signal };
  for (const name of ["pointermove", "pointerdown", "wheel", "touchstart", "keydown"])
    window.addEventListener(name, () => void (visitor.hasActed = true), {
      ...passive,
      capture: true,
    });

  window.addEventListener(
    "scroll",
    () => {
      const scroll = window.scrollY;
      if (destination === undefined && scroll !== last) {
        way = Math.sign(scroll - last);
        const isWithoutRecentInput =
          performance.now() - touchedAt > 1500 && "onscrollend" in window;
        clearTimeout(quiet);
        if (visitor.hasActed && !isWithoutRecentInput) settleIn(90);
      }
      last = scroll;
      if (!visitor.holdsBall) onScroll(scroll);
    },
    passive,
  );
  window.addEventListener(
    "scrollend",
    () => {
      if (destination === undefined && visitor.hasActed)
        settleIn(performance.now() - touchedAt < 1500 ? 20 : 120);
    },
    passive,
  );
  window.addEventListener(
    "wheel",
    ({ deltaY, deltaMode, target }) => {
      const now = performance.now();
      const by = deltaY * (deltaMode === 0 ? 1 : 30);
      const isTrackpadTail = Math.abs(by) < 2 && destination !== undefined && now - begun < 400;
      if (by === 0 || isTrackpadTail || isBusy(target)) return;
      const isNew = now - push.at > 900 || Math.sign(by) !== Math.sign(push.sum);
      push.sum = isNew ? by : push.sum + by;
      push.at = now;
      touchedAt = now;
      if (destination !== undefined) {
        halt();
        way = Math.sign(by);
      }
      giveTime(90);
    },
    passive,
  );
  window.addEventListener(
    "touchstart",
    ({ target }) => {
      isPressed = true;
      push.sum = 0;
      touchedAt = performance.now();
      halt();
      onTouchEndOf(target, signal, (fingersLeft) => {
        isPressed = fingersLeft > 0;
        touchedAt = performance.now();
        giveTime(120);
      });
    },
    passive,
  );
  window.addEventListener(
    "pointerdown",
    ({ pointerType }) => {
      if (pointerType !== "mouse") return;
      isPressed = true;
      halt();
    },
    passive,
  );
  for (const name of ["pointerup", "pointercancel"] as const)
    window.addEventListener(
      name,
      ({ pointerType }) => {
        if (pointerType !== "mouse") return;
        isPressed = false;
        if (destination === undefined) settleIn(160);
      },
      passive,
    );
  window.addEventListener("keydown", goByKey, { signal });
  signal.addEventListener("abort", halt);

  return {
    rideTo,
    halt,
    settleIn,
    get destination() {
      return destination ?? window.scrollY;
    },
  };
}

// PLATFORM: https://www.w3.org/TR/touch-events/#the-touchend-event ends a touch at the element where it began,
// and the event reaches no parent once the drawing has replaced that element.
function onTouchEndOf(
  touched: EventTarget | null,
  signal: AbortSignal,
  lift: (fingersLeft: number) => void,
): void {
  for (const name of ["touchend", "touchcancel"])
    touched?.addEventListener(
      name,
      (event) => lift(event instanceof TouchEvent ? event.touches.length : 0),
      { passive: true, once: true, signal },
    );
}

export function jumpTo(place: number): void {
  window.scrollTo({ top: place, behavior: "instant" });
}

function stepOf({ key, shiftKey, altKey, ctrlKey, metaKey, target }: KeyboardEvent): number {
  if (altKey || ctrlKey || metaKey) return 0;
  if (key === "ArrowDown" || key === "PageDown") return 1;
  if (key === "ArrowUp" || key === "PageUp") return -1;
  const isOnButton = target instanceof Element && target.closest("button") !== null;
  if (key !== " " || isOnButton) return 0;
  return shiftKey ? -1 : 1;
}
