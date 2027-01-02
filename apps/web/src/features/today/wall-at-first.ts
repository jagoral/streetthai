import type { TodayViewProps } from "./today-view.tsx";

/** The gecko sleeps on his wall until the phone has read what it knows. */
export const wallAtFirst: Pick<TodayViewProps, "picture" | "view" | "ground"> = {
  picture: { gecko: "asleep" },
  view: { zoom: 1.12, x: 0.6, y: 0.5, height: 330 },
  ground: "stairs",
};
