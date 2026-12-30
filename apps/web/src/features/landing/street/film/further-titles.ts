import { find } from "./film-error.ts";

/**
 * Writes what stands over the lights at the second and the third stop of a phone. Only the film shows it, so
 * the first page does not carry it.
 */
export function writeFurtherTitles(page: HTMLElement, signal: AbortSignal): void {
  const written = furtherStops.flatMap(({ stop, title }) => [
    line(`title further ${stop}`, title),
    line(`light-hint further ${stop}`, ["More topics. Tap a light to hear a phrase."]),
  ]);
  find<HTMLElement>(page, "#street-light-hint").after(...written);
  signal.addEventListener("abort", () => {
    for (const one of written) one.remove();
  });
}

const furtherStops = [
  { stop: "roof", title: ["Buses, hotels", "and rainy days"] },
  { stop: "last-light", title: ["Friends, beach days", "and birthdays"] },
] as const;

function line(className: string, rows: readonly string[]): HTMLElement {
  const words = document.createElement("p");
  words.className = className;
  words.setAttribute("aria-hidden", "true");
  for (const [index, row] of rows.entries()) {
    if (index > 0) words.append(" ", document.createElement("br"));
    words.append(row);
  }
  return words;
}
