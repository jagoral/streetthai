import type { CSSProperties } from "react";

/** What the camera shows of a picture. */
export interface PlaceView {
  /** 1 shows the whole width of the picture, and 2 half of it. A frame that is too high for that shows less. */
  readonly zoom: number;
  /** The point of the picture to look at, from 0 at the left and the top to 1. The edges of the picture stay outside. */
  readonly x: number;
  readonly y: number;
  /** How high the picture stands on a phone of 844 px. On a smaller one it has the same share, and gives way to words. */
  readonly height: number;
  /** Shows the whole width also in a frame that is too high for it. The picture then stands at the foot of the frame. */
  readonly isWhole?: boolean;
  /** What stands above this point, from 0 at the top to 1, never goes behind a card that lies over the lower edge. */
  readonly clearTo?: number;
}

export function view(zoom: number, x: number, y: number, height = 340): PlaceView {
  return { zoom, x, y, height };
}

/** The style of a picture with these proportions, so that its frame shows this view of it. */
export function cameraStyle(
  ratio: number,
  { zoom, x, y, isWhole = false, clearTo = 0 }: PlaceView,
): CSSProperties {
  const scale = isWhole ? `${zoom}` : `max(${zoom}, ${ratio} * tan(atan2(100cqh, 100cqw)))`;
  const across = `clamp(100cqw - 100cqw * ${scale}, 50cqw - ${x * 100}cqw * ${scale}, 0px)`;
  const high = 100 / ratio;
  const atFoot = `100cqh - ${high}cqw * ${scale}`;
  const overCard = `100cqh - ${cardOverPicture} - ${clearTo * high}cqw * ${scale}`;
  const down = `max(${atFoot}, min(58cqh - ${y * high}cqw * ${scale}, ${overCard}, 0px))`;
  return { aspectRatio: ratio, scale, translate: `${across} ${down}` };
}

const cardOverPicture = "38px";

/** How wide the gecko on his wall is for his height. */
export const geckoRatio = 342 / 262;
