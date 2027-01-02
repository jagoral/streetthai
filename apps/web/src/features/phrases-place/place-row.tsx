import type { PhrasePlace } from "@streetthai/content/phrase-places";
import { useRouteContext } from "@tanstack/react-router";
import { where } from "../three-places/where.ts";
import { LinkRow } from "./link-row.tsx";
import { placeEnd } from "./place-lines.ts";
import { PlacePicture } from "./row-pictures.tsx";
import type { PhrasesPlace } from "./use-phrases-place.ts";

export interface PlaceRowProps {
  shown: PhrasePlace;
  place: PhrasesPlace;
  from: string;
}

/** The door of a place. It has a lock only when nothing behind it is the Learner's and little is free. */
export function PlaceRow({ shown, place, from }: PlaceRowProps) {
  const { dishCount } = useRouteContext({ from: "__root__" }).content;
  const { lines, library, listAccess } = place;
  const end = placeEnd(shown, lines, library, listAccess?.hasPaidAccess);
  const isWords = shown.id === "words";
  return (
    <LinkRow
      name={`place/${shown.id}`}
      from={from}
      way={isWords ? { to: "/phrases/words" } : { to: where.place, params: { id: shown.id } }}
      picture={<PlacePicture id={shown.id} />}
      title={shown.title}
      detail={shown.id === "eat" ? `${dishCount} dishes, the bill` : shown.hint}
      end={end.text}
      isLocked={end.isLocked}
    />
  );
}
