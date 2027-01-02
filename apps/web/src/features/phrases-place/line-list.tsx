import { useRouteContext } from "@tanstack/react-router";
import { pageGate, rowGate } from "../lines/line-gate.ts";
import { LineRow, LockedLineRow, MissingLineRow } from "../lines/line-row.tsx";
import type { StoredLine } from "../lines/row-line.ts";
import { useRowLines } from "../lines/use-row-lines.ts";
import { placeLinkClassName } from "../three-places/place-parts.tsx";
import { passHeading } from "../phrases/pass-heading.ts";
import type { PhraseSearch } from "../one-phrase/phrase-search.ts";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import type { PhrasesPlace } from "./use-phrases-place.ts";

export interface LineListProps {
  ids: readonly string[];
  place: PhrasesPlace;
  /** What the page is called, for the way back. */
  from: string;
  brought?: readonly StoredLine[] | undefined;
  /** What the page of a line has to know of this list. */
  search?: PhraseSearch | undefined;
  /** What a locked line says under its English, unless it is the Thailand Pass alone. */
  lockedNote?: ((topicId: string) => string) | undefined;
  /** The line that plays now as a part of a longer playback. */
  inTurn?: { readonly id: string; readonly playback: ClipPlayback } | undefined;
}

/**
 * Lines in a list, in the order of `ids`. A line that a talk has taught plays and shows here, with and
 * without the Thailand Pass. Any other one that needs the Pass has a lock.
 */
export function LineList({
  ids,
  place: { access, lines, phrases },
  from,
  brought,
  search,
  lockedNote = () => passHeading,
  inTurn,
}: LineListProps) {
  const gateOf = (id: string) => {
    const phrase = phrases.get(id);
    return phrase === undefined ? "open" : rowGate(phrase, access, lines);
  };
  const openIds = ids.filter((id) => gateOf(id) === "open");
  const { isWaiting, lineOf, retry } = useRowLines(openIds, brought);
  const isMissing = !isWaiting && openIds.some((id) => lineOf(id)?.heard === undefined);
  const { content } = useRouteContext({ from: "__root__" });
  return (
    <>
      <ul>
        {ids.map((id, index) => {
          const phrase = phrases.get(id);
          const gate = gateOf(id);
          if (phrase !== undefined && gate !== "open") {
            return (
              <LockedLineRow
                key={id}
                line={phrase}
                note={lockedNote(phrase.topicId)}
                from={from}
                isLocked={gate === "locked"}
              />
            );
          }
          const meaning = content.wordMeaning(id);
          const line = lineOf(id) ?? (meaning && { id, meaning, heard: undefined });
          if (!line) return <MissingLineRow key={id} isWaiting={isWaiting} />;
          return (
            <LineRow
              key={id}
              line={line}
              from={from}
              hasPage={phrase !== undefined && pageGate(phrase, access, lines) === "open"}
              search={search}
              preload={index < mostPreloaded}
              heardInTurn={inTurn?.id === id ? inTurn.playback : undefined}
            />
          );
        })}
      </ul>
      {isMissing && (
        <div className="flex flex-wrap items-center gap-x-4 py-1">
          <p role="status" className="text-ui-note text-pretty text-muted-foreground">
            Some sounds didn’t load. Check your connection.
          </p>
          <button type="button" onClick={retry} className={placeLinkClassName}>
            Try again
          </button>
        </div>
      )}
    </>
  );
}

const mostPreloaded = 50;
