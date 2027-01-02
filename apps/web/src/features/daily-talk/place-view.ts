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
  /** Shows all from this point, from 0 at the top to 1, down to the foot of the picture, and steps back for it in a low frame. */
  readonly wholeFrom?: number;
  /** What stands above this point, from 0 at the top to 1, never goes behind a card that lies over the lower edge. */
  readonly clearTo?: number;
  /** The view in a frame so low that the buttons over the picture would cover what this one shows. */
  readonly low?: Pick<PlaceView, "zoom" | "x" | "y">;
}

export function view(zoom: number, x: number, y: number, height = 340): PlaceView {
  return { zoom, x, y, height };
}

/** The style of a picture with these proportions, so that its frame shows this view of it. */
export function cameraStyle(
  ratio: number,
  { zoom, x, y, isWhole = false, wholeFrom, clearTo = 0 }: PlaceView,
  { goesOnOutside = false }: PictureOfPlace = {},
): CSSProperties {
  const near = goesOnOutside ? `max(${farthest}, min(${zoom}, ${zoom} * ${roomOverCard}))` : zoom;
  const fills = `${ratio} * tan(atan2(100cqh, 100cqw))`;
  const scale = isWhole
    ? `${zoom}`
    : wholeFrom === undefined
      ? `max(${near}, ${fills})`
      : `max(${fills}, min(${zoom}, ${fills} / ${1 - wholeFrom}))`;
  const beside = `100cqw - 100cqw * ${scale}`;
  const least = `max(100cqw - ${drawnTo}cqw * ${scale}, min(0px, ${beside}))`;
  const most = `min(${drawnFrom}cqw * ${scale}, max(0px, ${beside}))`;
  const across = `clamp(${least}, 50cqw - ${x * 100}cqw * ${scale}, ${most})`;
  const high = 100 / ratio;
  const atFoot = `100cqh - ${high}cqw * ${scale}`;
  const overCard = `100cqh - ${cardOverPicture} - ${clearTo * high}cqw * ${scale}`;
  const middle = goesOnOutside ? "min(58cqh, 66cqh - 26px)" : "58cqh";
  const down = `max(${atFoot}, min(${middle} - ${y * high}cqw * ${scale}, ${overCard}, 0px))`;
  return { aspectRatio: ratio, scale, translate: `${across} ${down}` };
}

interface PictureOfPlace {
  /** The drawing goes on beside its box. The camera then steps back in a low frame, so that a whole thing fits. */
  readonly goesOnOutside?: boolean;
}

const cardOverPicture = "38px";
/** 1 from a frame of 240 px on, and less in a lower one. */
const roomOverCard = "tan(atan2(100cqh - 30px, 210px))";
/** Farther away the frame would show where the drawing of a street ends. */
const farthest = 0.63;
/** How far the drawing of a street goes to the left and to the right, for a box that is 100 wide. */
const [drawnFrom, drawnTo] = [(60 / 164) * 100, (232 / 164) * 100];

/** How wide the gecko on his wall is for his height. */
export const geckoRatio = 342 / 262;
