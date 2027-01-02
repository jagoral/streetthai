import type { PlaceView } from "../daily-talk/place.tsx";

export function view(zoom: number, x: number, y: number, height = 340): PlaceView {
  return { zoom, x, y, height };
}
