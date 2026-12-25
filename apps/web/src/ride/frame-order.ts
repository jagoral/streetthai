import type { RideMotion } from "./ride-motion.ts";

/** One source of frames for two that must take turns: what `first` moves, `after` finds in its new place. */
export interface FrameOrder {
  readonly first: RideMotion;
  readonly after: RideMotion;
}

export function createFrameOrder(motion: RideMotion): FrameOrder {
  const turns = [new Set<Draw>(), new Set<Draw>()] as const;
  let cancelFrame: (() => void) | undefined;

  function drawAll(time: number): void {
    cancelFrame = undefined;
    for (const turn of turns) {
      const draws = [...turn];
      turn.clear();
      for (const draw of draws) draw(time);
    }
  }

  function turnOf(turn: Set<Draw>): RideMotion {
    return {
      reduced: () => motion.reduced(),
      nextFrame(draw) {
        const own: Draw = (time) => draw(time);
        turn.add(own);
        cancelFrame ??= motion.nextFrame(drawAll);
        return () => {
          turn.delete(own);
          if (turns.some(({ size }) => size > 0)) return;
          cancelFrame?.();
          cancelFrame = undefined;
        };
      },
    };
  }

  return { first: turnOf(turns[0]), after: turnOf(turns[1]) };
}

type Draw = (time: number) => void;
