import { useRouter } from "@tanstack/react-router";
import { useLayoutEffect } from "react";
import { phoneChange, type ScreenChange } from "../../lib/screen-change.ts";

/**
 * The `viewTransition` between the list and a day: the picture that was tapped grows to the large one, and on the way
 * back it goes into its row again. Both carry the id of the day in `data-travels`. Where none of them is in sight, the
 * screen changes as everywhere else.
 */
export function dayTravel(id: string): ScreenChange {
  return {
    types(navigation) {
      settle();
      const types = phoneChange.types(navigation);
      if (types === false || !nameInSight(id)) return types;
      carried = id;
      return ["day"];
    },
  };
}

/** Lets the picture of a day arrive on the page that calls it. */
export function useDayArrival(): void {
  const router = useRouter();
  useLayoutEffect(() => router.subscribe("onRendered", land), [router]);
}

let carried: string | undefined;

function land(): void {
  if (carried === undefined) return;
  const id = carried;
  settle();
  nameInSight(id);
  void document.activeViewTransition?.finished.then(settle, settle);
}

function settle(): void {
  carried = undefined;
  for (const picture of picturesOfDays()) picture.style.removeProperty("view-transition-name");
}

function nameInSight(id: string): boolean {
  const picture = picturesOfDays().find((one) => {
    const { top, bottom, height } = one.getBoundingClientRect();
    return one.dataset["travels"] === id && height > 0 && bottom > 0 && top < window.innerHeight;
  });
  picture?.style.setProperty("view-transition-name", "day-picture");
  return picture !== undefined;
}

function picturesOfDays(): readonly SVGElement[] {
  return [...document.querySelectorAll<SVGElement>("[data-travels]")];
}
