import type { ContentCatalog } from "@streetthai/content";
import { phrasePlaces, type PhrasePlace } from "@streetthai/content/phrase-places";
import { notFound } from "@tanstack/react-router";
import { storedLine, type StoredLine } from "../lines/row-line.ts";
import { dayOneLines } from "./phrases-words.ts";

/** What the page of a place brings with it. */
export interface LoadedPlace {
  readonly id: PhrasePlace["id"];
  readonly title: string;
  /** Its free lines. */
  readonly lines: readonly StoredLine[];
  /** The dishes on top of it. Only "Eat and drink" has them. */
  readonly dishes: readonly { readonly slug: string; readonly name: string }[];
}

export async function loadPlace(content: ContentCatalog, id: string): Promise<LoadedPlace> {
  const place = phrasePlaces.find((one) => one.id === id && one.id !== "words");
  if (place === undefined) throw notFound();
  const free = new Set(
    content.phrases.filter(({ access }) => access === "free").map((phrase) => phrase.id),
  );
  const ids = place.groups.flatMap(({ phrases }) => phrases).filter((one) => free.has(one));
  return {
    id: place.id,
    title: place.title,
    lines: await loadLines(content, ids),
    dishes: place.id === "eat" ? await firstDishes(content) : [],
  };
}

/** What Phrases brings with it: the lines for the first day, and the place that a laptop opens beside the list. */
export async function loadPhrases(content: ContentCatalog) {
  const [dayOne, eat] = await Promise.all([
    loadLines(content, dayOneLines),
    loadPlace(content, "eat"),
  ]);
  return { dayOne, eat };
}

/** The lines of `ids` as a page can bring them with it. One that the library does not have is left out. */
export async function loadLines(
  content: ContentCatalog,
  ids: readonly string[],
): Promise<readonly StoredLine[]> {
  const cards = await Promise.all(ids.map((id) => content.getPhrase(id)));
  return cards.flatMap((card) => (card === undefined ? [] : [storedLine(card)]));
}

async function firstDishes(content: ContentCatalog): Promise<LoadedPlace["dishes"]> {
  const dishes = await content.listDishes();
  return wellKnown.flatMap((slug) =>
    dishes.filter((dish) => dish.slug === slug).map(({ name }) => ({ slug, name })),
  );
}

const wellKnown = ["pad-thai", "khao-pad", "som-tam", "green-curry", "khao-soi", "moo-ping"];
