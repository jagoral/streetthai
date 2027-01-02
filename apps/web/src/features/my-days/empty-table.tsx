import { useEffect, useRef, useState } from "react";
import { cn } from "../../lib/utils.ts";
import type { TalkClock } from "../daily-talk/talk-clock.ts";
import { StreetPicture } from "../street-pictures/street-picture.tsx";

export interface EmptyTableProps {
  clock: TalkClock;
  className?: string;
}

/** Nothing lies on the table yet, and the cat shrugs about it, once. With less motion the picture shows the shrug. */
export function EmptyTable({ clock, className }: EmptyTableProps) {
  const self = useRef<HTMLDivElement>(null);
  const [isReduced] = useState(() => clock.reduced());
  useEffect(() => {
    if (isReduced) return;
    let stop: (() => void) | undefined;
    let isHere = true;
    import("../acts/empty-table.ts").then(
      ({ playEmptyTable }) => {
        if (isHere && self.current !== null) stop = playEmptyTable(self.current, clock);
      },
      () => undefined,
    );
    return () => {
      isHere = false;
      stop?.();
    };
  }, [clock, isReduced]);
  return (
    <div ref={self} data-slot="empty-table" className={cn("overflow-hidden", className)}>
      <StreetPicture
        name={isReduced ? "home/empty-table-shrug" : "home/empty-table"}
        format="tile"
        isMovable={!isReduced}
        className="size-full overflow-visible rounded-none"
      />
    </div>
  );
}
