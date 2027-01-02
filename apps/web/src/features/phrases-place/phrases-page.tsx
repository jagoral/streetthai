import { useRouteContext } from "@tanstack/react-router";
import { useRef, useState } from "react";
import type { StoredLine } from "../lines/row-line.ts";
import { PlaceHeader, PlacePage } from "../three-places/place-parts.tsx";
import { useTappedAgain } from "../three-places/tapped-again.ts";
import { WordField, putKeyboardAway } from "../words/word-field.tsx";
import { OftenLookedFor } from "./often-looked-for.tsx";
import { PhrasesHome } from "./phrases-home.tsx";
import { phrasesName } from "./phrases-words.ts";
import { usePhrasesPlace } from "./use-phrases-place.ts";
import { usePlaceSearch } from "./use-place-search.tsx";
import { Shelf } from "../shelf/shelf.tsx";
import { ShelfPlays } from "../shelf/shelf-play.tsx";

export interface PhrasesPageProps {
  dayOne: readonly StoredLine[];
}

/**
 * Phrases on a phone. A tap on the field, or a second one on the tab, opens the search in the place of the page, and
 * the results stand there while the Learner types.
 */
export function PhrasesPage({ dayOne }: PhrasesPageProps) {
  const place = usePhrasesPlace();
  const { focusReturn } = useRouteContext({ from: "__root__" });
  const search = usePlaceSearch(place);
  const [isOpen, setIsOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const toField = () => box.current?.querySelector("input")?.focus();
  useTappedAgain(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    toField();
  });
  const isSearching = search.hasField && (isOpen || search.text !== "");
  const leave = () => {
    search.look("");
    setIsOpen(false);
    putKeyboardAway();
  };
  return (
    <PlacePage>
      {isSearching ? (
        <h1 className="sr-only">Search in {phrasesName}</h1>
      ) : (
        <PlaceHeader title={phrasesName} />
      )}
      {search.hasField && (
        <div
          key="field"
          onFocus={() => {
            if (!isSearching) focusReturn.forget("lines");
            setIsOpen(true);
          }}
          className={isSearching ? "flex items-center gap-3 pt-2" : undefined}
        >
          <div className="min-w-0 flex-1">
            <WordField
              ref={box}
              text={search.text}
              onChange={search.look}
              onEnter={(field) => field.blur()}
              onKeyDown={({ key }) => {
                if (key === "Escape") leave();
              }}
            />
          </div>
          {isSearching && search.text === "" && (
            <button
              type="button"
              onClick={leave}
              className="min-h-11 shrink-0 text-ui-md font-medium touch-control transition-opacity duration-120 ease-settle active:opacity-60"
            >
              Cancel
            </button>
          )}
        </div>
      )}
      {isSearching && search.status}
      {!isSearching && (
        <ShelfPlays>
          <Shelf className="mt-3 [@media(max-height:30rem)]:hidden" />
          <PhrasesHome place={place} dayOne={dayOne} />
        </ShelfPlays>
      )}
      {isSearching && search.results !== false && (
        <div onClick={putKeyboardAway}>{search.results}</div>
      )}
      {isSearching && search.results === false && (
        <OftenLookedFor
          onPick={(word, isByKey) => {
            search.look(word);
            if (isByKey) toField();
            else putKeyboardAway();
          }}
        />
      )}
    </PlacePage>
  );
}
