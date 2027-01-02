import { phraseGate, type TopicPhrase } from "@streetthai/content";
import { useRouteContext } from "@tanstack/react-router";
import { Tick } from "../../components/tick.tsx";
import { openerIn } from "../../lib/focus-return.ts";
import { useOwnHint } from "../about-you/own-words.ts";
import { GoodToKnowRow } from "../phrases/good-to-know.tsx";
import type { PhrasesPlace } from "../phrases-place/use-phrases-place.ts";
import { LettersHelp } from "../sounds/letters-help.tsx";
import { where } from "../three-places/where.ts";
import { usePlaces } from "../topics/places.ts";
import { wordsOfPhrase } from "../words/phrase-words.ts";
import { OtherRow } from "./other-row.tsx";

export interface OtherRowsProps {
  card: TopicPhrase;
  place: PhrasesPlace;
  /** Whether the phrase only waits beside the open one. Its rows then take no focus back. */
  isBeside?: boolean;
  className?: string;
}

/** What else belongs to a phrase, under its answers: a fuller way to say it, the words for it, its Build-up and its note. */
export function OtherRows({
  card,
  place: { access },
  isBeside = false,
  className,
}: OtherRowsProps) {
  const { content, places } = useRouteContext({ from: "__root__" });
  const { built = [] } = usePlaces(places);
  const { id, topicId, meaning: from, goodToKnow } = card;
  const fuller = content.fullerVersion(id);
  const isLocked = fuller !== undefined && phraseGate(fuller, access) === "locked";
  const words = wordsOfPhrase(content, id, useOwnHint()(id));
  const buildUp = content.topics
    .find((topic) => topic.id === topicId)
    ?.scenes.flatMap(({ buildUps }) => buildUps)
    .find(({ phrase }) => phrase.id === id);
  return (
    <div className={className}>
      {fuller !== undefined && (
        <OtherRow
          name={`${isBeside ? "beside" : "fuller"}/${id}`}
          from={from}
          way={
            isLocked
              ? { to: "/plans", search: { phrase: fuller.id } }
              : { to: where.phrase, params: { id: fuller.id } }
          }
          label="You can also say"
          isLocked={isLocked}
        >
          {fuller.meaning}
        </OtherRow>
      )}
      {words !== undefined && (
        <OtherRow
          name={`words/${id}`}
          from={from}
          way={{ to: "/phrases/words/$id", params: { id: words.set.id } }}
          label={words.label}
        >
          {words.set.title}
        </OtherRow>
      )}
      {buildUp !== undefined && (
        <OtherRow
          name={`build/${id}`}
          from={from}
          way={{ to: "/phrases/build/$id", params: { id: buildUp.id } }}
          sign={
            built.includes(id) && (
              <>
                <span className="sr-only">Done</span>
                <Tick className="size-5 shrink-0" />
              </>
            )
          }
        >
          {`Learn it in ${buildUp.tones.male.length} steps`}
        </OtherRow>
      )}
      {goodToKnow !== undefined && <GoodToKnowRow note={goodToKnow} />}
      <LettersHelp name={openerIn("letters", id)} syllables={card.lines.male.syllables} />
    </div>
  );
}
