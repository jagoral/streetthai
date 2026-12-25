import { useRef, type PointerEvent, type RefObject } from "react";

/** What a finger does with the words. */
export interface SwipeHand {
  drag(by: number, time: number): void;
  /** Lets the words go back to where they were, from rest or with the speed of the finger. */
  letGo(isAtRest: boolean): void;
}

export interface SwipeOptions {
  hand: RefObject<SwipeHand | null>;
  step: number;
  steps: number;
  /** Whether the words wait for the finger to let go, for reduced motion. */
  reduced: () => boolean;
  /** Hears that a finger took the words, and which step it let them go to. */
  onHold: () => void;
  onStep: (step: number) => void;
}

export interface SwipeHandlers {
  onPointerDown: (event: PointerEvent) => void;
  onPointerMove: (event: PointerEvent) => void;
  onPointerUp: (event: PointerEvent) => void;
  onPointerCancel: (event: PointerEvent) => void;
}

/**
 * A swipe that moves the words of a step themselves. The first px do not count, a second finger is
 * ignored, and a drag that starts on the ring belongs to the ball.
 */
export function useSwipe({
  hand,
  step,
  steps,
  reduced,
  onHold,
  onStep,
}: SwipeOptions): SwipeHandlers {
  const swipe = useRef<Swipe | undefined>(undefined);

  function follow(event: PointerEvent): Swipe | undefined {
    const { current } = swipe;
    if (current === undefined || event.pointerId !== current.pointer) return undefined;
    if (current.step !== step) {
      swipe.current = undefined;
      return undefined;
    }
    const { clientX: x, clientY: y, timeStamp: time } = event;
    if (!current.moves) {
      const across = x - current.x;
      if (Math.abs(y - current.y) > slack && Math.abs(y - current.y) > Math.abs(across)) {
        swipe.current = undefined;
        return undefined;
      }
      if (Math.abs(across) < slack) return undefined;
      current.moves = true;
      current.x += Math.sign(across) * slack;
      current.last = current.x;
      event.currentTarget.setPointerCapture(event.pointerId);
      if (!reduced()) {
        onHold();
        hand.current?.drag(0, current.time);
      }
    }
    const passed = time - current.time;
    if (passed > pause || (passed > 0 && x !== current.last)) {
      current.speed = (x - current.last) / passed;
      current.last = x;
      current.time = time;
    }
    return current;
  }

  function finish(event: PointerEvent): void {
    const current = follow(event);
    if (event.pointerId === swipe.current?.pointer) swipe.current = undefined;
    if (current === undefined) return;
    const by = event.clientX - current.x;
    const isFlick = Math.abs(current.speed) > flickSpeed;
    const goesOn = isFlick ? current.speed * by > 0 : Math.abs(by) >= pointOfNoReturn;
    const next = by < 0 ? step + 1 : step - 1;
    if (event.type === "pointerup" && goesOn && next >= 0 && next < steps) onStep(next);
    else if (!reduced()) hand.current?.letGo(current.speed === 0);
  }

  return {
    onPointerDown(event) {
      const { target, pointerId: pointer, clientX: x, clientY: y, timeStamp: time } = event;
      const onBall = target instanceof Element && target.closest('[data-slot="ball-handle"]');
      if (!event.isPrimary || event.button !== 0 || onBall || swipe.current !== undefined) return;
      swipe.current = { pointer, step, x, y, last: x, time, speed: 0, moves: false };
    },
    onPointerMove(event) {
      if (event.buttons === 0) {
        finish(event);
        return;
      }
      const current = follow(event);
      if (current !== undefined && !reduced()) {
        hand.current?.drag(event.clientX - current.x, event.timeStamp);
      }
    },
    onPointerUp: finish,
    onPointerCancel: finish,
  };
}

const slack = 8;
const pointOfNoReturn = 64;
/** In px per ms. */
const flickSpeed = 0.4;
/** A finger lets go a moment after its last move. Only a longer rest than this takes its speed, in ms. */
const pause = 60;

interface Swipe {
  readonly pointer: number;
  /** The step it began on. When that is no longer open, the finger has nothing to move. */
  readonly step: number;
  x: number;
  readonly y: number;
  last: number;
  time: number;
  speed: number;
  moves: boolean;
}
