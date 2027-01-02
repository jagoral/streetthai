import { useEffect } from "react";
import { useLate } from "../../lib/use-late.ts";
import { cn } from "../../lib/utils.ts";
import { useShelfPlay, useTellShelf } from "./shelf-play.tsx";
import { SleepingCat } from "./sleeping-cat.tsx";

export interface ShelfProps {
  className?: string;
}

/**
 * The shelf under the search of *Phrases*. The cat sleeps on it until a line plays, and then the word of the line is
 * acted there. The cat comes with the page, and everything else loads after it.
 */
export function Shelf({ className }: ShelfProps) {
  const play = useShelfPlay();
  const tell = useTellShelf();
  const Scene = useLate(loadScene, true);
  useEffect(() => () => tell({ type: "rest" }), [tell]);
  return (
    <div
      aria-hidden="true"
      data-slot="shelf"
      className={cn("h-[118px] max-w-105 overflow-hidden rounded-[22px]", className)}
      style={{ background: "var(--street-day, #e3eddf) var(--street-night, #23402f)" }}
    >
      {Scene === undefined ? <SleepingCat /> : <Scene play={play} />}
    </div>
  );
}

const loadScene = async () => (await import("./shelf-scene.tsx")).ShelfScene;
