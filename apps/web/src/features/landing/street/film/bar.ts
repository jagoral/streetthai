import { find } from "./film-error.ts";
import type { StopName } from "./times.ts";
import type { Wardrobe } from "./wardrobe.ts";

export type Shown = StopName | "questions";

export function showBar(page: HTMLElement, wardrobe: Wardrobe, shown: Shown): void {
  const bar = find<HTMLElement>(page, "#street-bar");
  wardrobe.toggle(bar, "dark", isNightAt(shown));
  wardrobe.toggle(bar, "solid", shown === "end" || shown === "questions");
  wardrobe.toggle(bar, "aside", shown !== "glass");
  wardrobe.toggle(find(bar, ".small-start"), "is-away", shown === "glass" || shown === "end");
  wardrobe.attribute(bar, "data-scene", shown);
}

export function isNightAt(shown: Shown): boolean {
  return nights.has(shown);
}

const nights: ReadonlySet<Shown> = new Set(["door", "lights", "roof", "last-light", "end"]);
