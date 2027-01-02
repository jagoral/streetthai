import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { RideMotion } from "../../ride/ride-motion.ts";

/** A picture that moves by itself on its way to what it should show. `Shown` says what stands there in the end. */
export interface Stage<Shown> {
  /** Begins the way to this, from wherever everything is now. */
  show(next: Shown): void;
  /** Shows at once the one picture that says the same without moving. */
  showStill(next: Shown): void;
  advance(ms: number): void;
  /** Nothing moves, and nothing is still to come. */
  readonly isStill: boolean;
  drawInto(drawing: SVGSVGElement): void;
}

/** Lets a stage show this. It asks for frames only while something moves. Give what comes back to the SVG element. */
export function useStage<Shown>(
  create: () => Stage<Shown>,
  shown: Shown,
  motion: RideMotion,
): RefObject<SVGSVGElement | null> {
  const [stage] = useState(create);
  const drawing = useRef<SVGSVGElement>(null);
  const before = useRef<number>(undefined);

  useLayoutEffect(() => {
    if (motion.reduced()) stage.showStill(shown);
    else stage.show(shown);
    if (drawing.current !== null) stage.drawInto(drawing.current);
  }, [motion, shown, stage]);

  useEffect(() => {
    if (stage.isStill) return;
    let cancel = motion.nextFrame(draw);
    function draw(time: number) {
      if (before.current !== undefined) {
        stage.advance(Math.min(longestFrame, time - before.current));
      }
      before.current = time;
      if (drawing.current !== null) stage.drawInto(drawing.current);
      if (stage.isStill) before.current = undefined;
      else cancel = motion.nextFrame(draw);
    }
    return () => cancel();
  }, [motion, shown, stage]);

  return drawing;
}

/** In ms. After a longer pause, such as in another app, everything goes on from where it was. */
const longestFrame = 100;
