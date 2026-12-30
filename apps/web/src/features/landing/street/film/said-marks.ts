import { copiesOf, findAll } from "./film-error.ts";
import { fade } from "./placing.ts";
import type { SaidNow } from "./voice.ts";
import type { Wardrobe } from "./wardrobe.ts";

export function markSaid(page: HTMLElement, wardrobe: Wardrobe, said: SaidNow | undefined): void {
  for (const place of findAll(page, ".say, .pick, .over-picture"))
    wardrobe.toggle(place, "sounds-now", said !== undefined && place.contains(said.line));
  for (const button of findAll(page, ".say > .say-it"))
    wardrobe.attribute(
      button,
      "aria-pressed",
      `${button.parentElement?.contains(said?.line ?? null) ?? false}`,
    );
  const inApp = said?.line.closest("#street-app") ?? undefined;
  const id = inApp === undefined ? undefined : said?.line.dataset["line"];
  for (const row of findAll(page, ".row-lit")) fade(row, row.dataset["row"] === id ? 1 : 0);
  for (const screen of copiesOf(page, "screen"))
    screen.classList.toggle("sounding", id === "order");
}
