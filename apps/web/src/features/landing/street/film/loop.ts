import { clamp } from "./numbers.ts";

export interface Loop {
  wake(): void;
  stop(): void;
}

export interface LoopOptions {
  readonly isStill: boolean;
  run(seconds: number): boolean;
  draw(): void;
}

export function createLoop({ isStill, run, draw }: LoopOptions): Loop {
  let frame = 0;
  let before = 0;

  function tick(time: number): void {
    const seconds = clamp(time - before, 4, 50) / 1000;
    before = time;
    const isMoving = !isStill && run(seconds);
    draw();
    frame = isMoving ? requestAnimationFrame(tick) : 0;
  }

  return {
    wake() {
      if (frame !== 0) return;
      before = performance.now();
      frame = requestAnimationFrame(tick);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
  };
}
