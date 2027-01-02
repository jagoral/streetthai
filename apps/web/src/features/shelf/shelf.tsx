import { useEffect } from "react";
import { useLate } from "../../lib/use-late.ts";
import { cn } from "../../lib/utils.ts";
import { useShelfPlay, useTellShelf } from "./shelf-play.tsx";

export interface ShelfProps {
  className?: string;
}

/**
 * The shelf under the search of *Phrases*. The cat sleeps on it until a line plays, and then the word of the line is
 * acted there. Its room is there from the start, and its pictures load after the page.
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
      {Scene !== undefined && <Scene play={play} />}
    </div>
  );
}

const loadScene = async () => (await import("./shelf-scene.tsx")).ShelfScene;
