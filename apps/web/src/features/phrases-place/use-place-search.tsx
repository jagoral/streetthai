import { useRouteContext } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { useFinder } from "../words/use-finder.ts";
import { hasNothing, type FoundInPlace } from "./find-in-place.ts";
import { NothingFound, SearchResults, SearchStatus, useFoundInPlace } from "./search-results.tsx";
import type { PhrasesPlace } from "./use-phrases-place.ts";

export interface PlaceSearch {
  /** Whether the search is there. Without it, as when it could not load, the page has no field. */
  readonly hasField: boolean;
  readonly text: string;
  readonly look: (text: string) => void;
  /** `undefined` before the second letter, and while the search loads. */
  readonly found: FoundInPlace | undefined;
  /** Says what was found. It has to stand on the page before the Learner types, because a new line is often not read. */
  readonly status: ReactNode;
  readonly results: ReactNode;
}

/** The search of Phrases. What the Learner looked for is still there on the way back from a result. */
export function usePlaceSearch(place: PhrasesPlace): PlaceSearch {
  const { content, stage } = useRouteContext({ from: "__root__" });
  const [text, setText] = useState(() => stage.findText.phrases);
  const finder = useFinder(content);
  useEffect(() => {
    stage.foundTopic = undefined;
  }, [stage]);
  const library = typeof finder === "object" ? finder.find(text) : undefined;
  const found = useFoundInPlace(library, text, place);
  return {
    hasField: finder !== "failed",
    text,
    found,
    look(next) {
      stage.findText.phrases = next;
      setText(next);
    },
    status: <SearchStatus found={found} text={text} />,
    results:
      found !== undefined &&
      (hasNothing(found) ? (
        <NothingFound text={text} place={place} />
      ) : (
        <SearchResults key={text} found={found} text={text} place={place} />
      )),
  };
}
