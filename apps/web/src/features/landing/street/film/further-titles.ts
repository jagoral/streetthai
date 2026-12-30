import { find } from "./film-error.ts";
import { furtherStops } from "./light-stops.ts";

export interface FurtherTitles {
  readonly page: HTMLElement;
  readonly topics: number;
  readonly signal: AbortSignal;
}

/** Writes the titles and hints that only the film shows, so that the first page does not carry them. */
export function writeFurtherTitles({ page, topics, signal }: FurtherTitles): void {
  const hint = find<HTMLElement>(page, "#street-light-hint");
  const written = furtherStops.flatMap(({ stop, title, from, to = topics }) => [
    line(`title further ${stop}`, title),
    line(`light-hint further ${stop}`, [
      `Topics ${from + 1} to ${to}. Tap a light to hear a phrase.`,
    ]),
  ]);
  hint.after(...written);
  signal.addEventListener("abort", () => {
    for (const one of written) one.remove();
  });
}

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
