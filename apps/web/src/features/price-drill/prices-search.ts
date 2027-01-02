import type { LinkProps } from "@tanstack/react-router";
import type { LeftList } from "../../stage/stage-memory.ts";
import { originSearch, wayToFound, type FoundIn, type SetSearch } from "../saved/list-search.ts";

/** The part of the address of Listen to prices that keeps where it was opened, where one of these did. */
export interface PricesSearch extends SetSearch {
  /** The id of the Word Set that led there. `from` then says where the set was opened. */
  set?: string;
  /** The id of the Topic that led there. */
  topic?: string;
  /** The list whose field "Find a word" led there. */
  list?: FoundIn;
}

/** The link that Close, Done and Escape follow. */
export function pricesBack({ set, topic, list, from }: PricesSearch) {
  if (set !== undefined) {
    return {
      to: "/phrases/words/$id",
      params: { id: set },
      search: originSearch(from),
      resetScroll: false,
    } as const;
  }
  if (topic !== undefined) {
    return { to: "/topics/$id", params: { id: topic }, resetScroll: false } as const;
  }
  if (list !== undefined) return wayToFound(list).link;
  return { to: "/", resetScroll: false } as const;
}

/** How the Learner leaves Listen to prices. */
export interface PricesExit {
  readonly link: LinkProps;
  /** Hears that the Learner leaves, before the screen changes. */
  readonly onLeave: (by: LeftList["by"]) => void;
}
