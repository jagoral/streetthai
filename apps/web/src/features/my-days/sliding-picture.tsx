import { useState } from "react";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import { cn } from "../../lib/utils.ts";
import { DayPicture, type DayPictureProps } from "./day-picture.tsx";

export interface SlidingPictureProps extends Pick<DayPictureProps, "isTall"> {
  name: string | undefined;
  /** Its place in the order. A later one comes from the right, like the next page, and an earlier one from the left. */
  place: number | undefined;
}

/** The picture of the day that sounds. The next one slides in over it. It fills the element around it. */
export function SlidingPicture({ name, place, isTall = false }: SlidingPictureProps) {
  const [shown, setShown] = useState<Shown>({ name, place, last: undefined, isLater: true });
  if (shown.place !== place) {
    setShown({
      name,
      place,
      last: shown.name === undefined || prefersReducedMotion() ? undefined : shown.name,
      isLater: (place ?? 0) > (shown.place ?? 0),
    });
  }
  return (
    <div data-slot="sliding-picture" className="absolute inset-0 overflow-hidden bg-muted">
      {shown.last !== undefined && (
        <DayPicture name={shown.last} isTall={isTall} className="absolute inset-0 size-full" />
      )}
      {shown.name !== undefined && (
        <div
          key={shown.place}
          className={cn(
            "absolute inset-0",
            shown.last !== undefined && "transition-[translate] duration-420 ease-sheet",
            shown.last !== undefined &&
              (shown.isLater ? "starting:[translate:100%_0]" : "starting:[translate:-100%_0]"),
          )}
        >
          <DayPicture name={shown.name} isTall={isTall} className="size-full" />
        </div>
      )}
    </div>
  );
}

interface Shown {
  readonly name: string | undefined;
  readonly place: number | undefined;
  /** The one that lies under it while it comes. */
  readonly last: string | undefined;
  readonly isLater: boolean;
}
