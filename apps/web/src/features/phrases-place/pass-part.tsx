import type { PhrasePlace } from "@streetthai/content/phrase-places";
import { useRouteContext } from "@tanstack/react-router";
import { LockIcon } from "../../components/lock-icon.tsx";
import { passHeading } from "../phrases/pass-heading.ts";
import { PlacePart } from "../three-places/place-parts.tsx";
import { where } from "../three-places/where.ts";
import { countWords } from "../topics/topic-words.ts";
import { LinkRow } from "./link-row.tsx";
import { passPrice, setsInShort } from "./phrases-words.ts";
import { RowPicture, RowSetPicture } from "./row-pictures.tsx";
import type { PhrasesPlace } from "./use-phrases-place.ts";

export interface PassPartProps {
  shown: PhrasePlace;
  place: PhrasesPlace;
}

/**
 * What a place has with the Thailand Pass, once and under everything that is open: its Topics, and its Word Sets in one
 * row. Somebody who has the Pass sees no lock and no price, and an urgent place never names a price.
 */
export function PassPart({ shown, place: { freeDays, listAccess } }: PassPartProps) {
  const { content } = useRouteContext({ from: "__root__" });
  const topics = shown.topics.flatMap((id) => content.topics.find((one) => one.id === id) ?? []);
  const sets = shown.wordSets.flatMap(
    (id) => content.wordSets.find((set) => set.id === id && set.access === "pass") ?? [],
  );
  if (topics.length === 0 && sets.length === 0) return null;
  const isOpen = listAccess?.hasPaidAccess === true;
  const [only] = sets;
  return (
    <PlacePart
      title={isOpen ? "More phrases" : passHeading}
      sign={!isOpen && <LockIcon className="size-4.5 shrink-0" />}
      className="pt-7.5"
    >
      {!isOpen && shown.isUrgent !== true && (
        <p className="pb-1.5 text-ui-note text-balance text-muted-foreground">
          {passPrice(freeDays)}
        </p>
      )}
      <ul>
        {topics.map((topic) => (
          <LinkRow
            key={topic.id}
            name={`topic/${topic.id}`}
            from={shown.title}
            way={{ to: where.topic, params: { id: topic.id } }}
            picture={<RowPicture topic={topic.id} />}
            title={topic.title}
            detail={countWords(topic)}
          />
        ))}
        {only !== undefined && (
          <LinkRow
            name="words-for-it"
            from={shown.title}
            way={
              sets.length === 1
                ? { to: "/phrases/words/$id", params: { id: only.id } }
                : { to: "/phrases/words" }
            }
            picture={
              sets.length === 1 ? <RowSetPicture setId={only.id} /> : <RowPicture topic="words" />
            }
            title="Words for it"
            detail={setsInShort(sets.map(({ title }) => title))}
          />
        )}
      </ul>
    </PlacePart>
  );
}
