import { find } from "./film-error.ts";

/**
 * Writes what stands over the lights at the second and the third stop of a phone. Only the film shows it, so
 * the first page does not carry it.
 */
export function writeFurtherTitles(page: HTMLElement, signal: AbortSignal): void {
  const written = furtherStops.flatMap(({ stop, title: [first, second] }) => [
    line(`title further ${stop}`, `${first} <br>${second}`),
    line(`light-hint further ${stop}`, hint),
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

const hint =
  'More topics. <span class="for-mouse">Click</span><span class="for-touch">Tap</span> a light to hear a phrase.';

function line(className: string, markup: string): HTMLElement {
  const words = document.createElement("p");
  words.className = className;
  words.setAttribute("aria-hidden", "true");
  words.innerHTML = markup;
  return words;
}
