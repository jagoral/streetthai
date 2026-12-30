import { clamp } from "./numbers.ts";

export interface Glide {
  readonly goal: number | undefined;
  to(place: number): void;
  hold(place: number): void;
  stopAt(place: number): void;
}

export interface GlideOptions {
  readonly signal: AbortSignal;
  readonly isStill: boolean;
}

export function createGlide({ signal, isStill }: GlideOptions): Glide {
  const root = document.documentElement;
  let goal: number | undefined;
  let at = 0;
  let written = 0;
  let speed = 0;
  let before = 0;
  let frame = 0;

  function letGo(): void {
    cancelAnimationFrame(frame);
    goal = undefined;
    speed = 0;
    root.removeAttribute(glides);
  }

  function stopAt(place: number): void {
    jumpTo(place);
    letGo();
  }

  function step(now: number): void {
    if (goal === undefined) return;
    if (Math.abs(window.scrollY - written) > 2) return letGo();
    const seconds = clamp(now - before, 1, 50) / 1000;
    before = now;
    const [far, fade] = [at - goal, Math.exp(-pull * seconds)];
    const push = speed + pull * far;
    at = goal + (far + push * seconds) * fade;
    speed = (speed - pull * push * seconds) * fade;
    if (Math.abs(at - goal) < 0.5 && Math.abs(speed) < 20) return stopAt(goal);
    jumpTo(at);
    written = window.scrollY;
    frame = requestAnimationFrame(step);
  }

  signal.addEventListener("abort", letGo);
  window.addEventListener("touchstart", letGo, { passive: true, signal });

  return {
    get goal() {
      return goal;
    },
    to(place) {
      const isMoving = goal !== undefined;
      goal = place;
      root.setAttribute(glides, "");
      if (isStill) {
        jumpTo(place);
        return letGo();
      }
      if (isMoving) return;
      at = window.scrollY;
      written = at;
      before = performance.now();
      frame = requestAnimationFrame(step);
    },
    hold(place) {
      cancelAnimationFrame(frame);
      goal = undefined;
      speed = 0;
      root.setAttribute(glides, "");
      jumpTo(place);
    },
    stopAt,
  };
}

export function jumpTo(place: number): void {
  window.scrollTo({ top: place, behavior: "instant" });
}

const glides = "data-glides";
const pull = 6.4;
