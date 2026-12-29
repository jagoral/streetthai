import { clamp } from "./numbers.ts";

export interface Clock {
  readonly now: number;
  readonly target: number;
  follow(time: number): void;
  showAt(time: number): void;
  wake(): void;
  stop(): void;
}

export interface ClockOptions {
  readonly isStill: boolean;
  run(seconds: number): boolean;
  draw(time: number, seconds: number): void;
}

export function createClock({ isStill, run, draw }: ClockOptions): Clock {
  let [now, target] = [0, 0];
  let [frame, before, lastTick] = [0, 0, 0];
  let arrival: ReturnType<typeof setTimeout> | undefined;

  function tick(time: number): void {
    const passed = clamp(time - before, 8, 400);
    const seconds = Math.min(passed, 50) / 1000;
    before = time;
    lastTick = performance.now();
    const isLate = isStill || passed > 130;
    now = isLate ? target : now + (target - now) * (1 - Math.exp(-passed / 95));
    if (Math.abs(target - now) < 0.0004) now = target;
    const isMoving = !isStill && run(seconds);
    draw(now, seconds);
    frame = now === target && !isMoving ? 0 : requestAnimationFrame(tick);
  }

  function wake(): void {
    if (frame !== 0) return;
    before = performance.now();
    lastTick = before;
    frame = requestAnimationFrame(tick);
  }

  function showAt(time: number): void {
    now = time;
    target = time;
    draw(now, usualFrame);
  }

  return {
    get now() {
      return now;
    },
    get target() {
      return target;
    },
    follow(time) {
      target = time;
      const isLate = frame !== 0 && performance.now() - lastTick > 140;
      if (Math.abs(target - now) > 1.1 || isLate) showAt(target);
      wake();
      clearTimeout(arrival);
      arrival = setTimeout(() => {
        if (now !== target) showAt(target);
      }, 520);
    },
    showAt,
    wake,
    stop() {
      cancelAnimationFrame(frame);
      clearTimeout(arrival);
      frame = 0;
    },
  };
}

const usualFrame = 0.016;
