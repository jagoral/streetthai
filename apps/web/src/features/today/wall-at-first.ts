import type { PlaceView } from "../daily-talk/place.tsx";
import type { TodayViewProps } from "./today-view.tsx";

/** The gecko in the middle, also in the tall picture of a laptop. */
export const wallView: PlaceView = { zoom: 1.12, x: 0.42, y: 0.46, height: 330 };

/** The gecko sleeps on his wall until the phone has read what it knows. */
export const wallAtFirst: Pick<TodayViewProps, "picture" | "view" | "ground"> = {
  picture: { gecko: "asleep" },
  view: wallView,
  ground: "stairs",
};
