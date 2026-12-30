import type { StyledElement, Wardrobe } from "./wardrobe.ts";

export function show(wardrobe: Wardrobe, element: Element, isShown: boolean): void {
  wardrobe.toggle(element, "is-away", !isShown);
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
