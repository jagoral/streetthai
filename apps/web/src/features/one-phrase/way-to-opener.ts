import type { ContentCatalog } from "@streetthai/content";
import { asTitle } from "../../lib/as-title.ts";
import type { WayBack } from "../../lib/came-from.tsx";
import { toPhrases } from "../phrases-place/to-phrases.ts";
import { originSearch, wayToFound } from "../saved/list-search.ts";
import { where } from "../three-places/where.ts";
import { wordsList, wordsOf } from "../words/set-words.ts";
import type { PhraseSearch } from "./phrase-search.ts";

/** What opened a phrase that stands alone. */
export interface Opener {
  readonly way: WayBack;
  /** The name under which a page outside the three places keeps how far it was scrolled. */
  readonly scrolled?: string;
}

/**
 * What `search` names as the opener of the phrase `id`: the shorter phrase, "Find a word" or a Word Set. There is none
 * for a phrase that stands in a list, nor for an opener that this build does not have.
 */
export function openerOf(
  id: string,
  search: PhraseSearch,
  content: Pick<ContentCatalog, "phrases" | "wordSets" | "fullerVersion">,
): Opener | undefined {
  const { simple, ...behind } = search;
  if (simple !== undefined) {
    const phrase = content.phrases.find((one) => one.id === simple);
    if (phrase === undefined || content.fullerVersion(simple)?.id !== id) return undefined;
    const link = { to: where.phrase, params: { id: simple }, search: behind, ...leftThere };
    return { way: { name: asTitle(phrase.meaning), link } };
  }
  if (search.list === "words") {
    const { name, link } = wayToFound("words");
    return { way: { name, link: { ...link, ...leftThere } }, scrolled: wordsList };
  }
  if (search.list === "phrases") {
    return { way: { name: toPhrases.name, link: { ...toPhrases.link, ...leftThere } } };
  }
  const set =
    search.list === undefined ? content.wordSets.find((one) => one.id === search.set) : undefined;
  if (set === undefined) return undefined;
  return {
    way: {
      name: set.title,
      link: {
        to: "/phrases/words/$id",
        params: { id: set.id },
        search: originSearch(search.from),
        ...leftThere,
      },
    },
    scrolled: wordsOf(set.id),
  };
}

const leftThere = { state: { isWayBack: true }, resetScroll: false } as const;
