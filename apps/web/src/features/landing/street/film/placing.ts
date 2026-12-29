import type { Camera, Room } from "./camera.ts";
import type { StyledElement, Wardrobe } from "./wardrobe.ts";

export function placeWorld(world: Element, { width, height }: Room, { x, y, zoom }: Camera): void {
  const [left, top] = [width / 2 - x * zoom, height / 2 - y * zoom];
  setTransform(world, `translate(${left.toFixed(2)} ${top.toFixed(2)}) scale(${zoom.toFixed(6)})`);
}

export interface Pin {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

export function pinOf({ width, height }: Room, home: Camera, { x, y, zoom }: Camera): Pin {
  const scale = zoom / home.zoom;
  return {
    x: (home.x - x) * zoom + (width / 2) * (1 - scale),
    y: (home.y - y) * zoom + (height / 2) * (1 - scale),
    scale,
  };
}

export function pinTransform({ x, y, scale }: Pin): string {
  return `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${scale.toFixed(5)})`;
}

export function show(wardrobe: Wardrobe, element: Element, isShown: boolean): void {
  wardrobe.toggle(element, "is-away", !isShown);
}

export function open(wardrobe: Wardrobe, element: Element, isOpen: boolean): void {
  wardrobe.toggle(element, "is-gone", !isOpen);
}

export function see(drawing: StyledElement, isSeen: boolean): void {
  setStyle(drawing, "display", isSeen ? "" : "none");
}

export function fade(drawing: StyledElement, share: number): void {
  setStyle(drawing, "opacity", `${+share.toFixed(3)}`);
}

export function setTransform(drawing: Element, transform: string): void {
  setAttributeIfChanged(drawing, "transform", transform);
}

export function turn(drawing: Element, degrees: number, around = ""): void {
  setTransform(drawing, `rotate(${degrees.toFixed(2)}${around === "" ? "" : ` ${around}`})`);
}

export function setAttributeIfChanged(drawing: Element, name: string, value: string): void {
  if (drawing.getAttribute(name) !== value) drawing.setAttribute(name, value);
}

function setStyle({ style }: StyledElement, property: string, value: string): void {
  if (style.getPropertyValue(property) !== value) style.setProperty(property, value);
}
