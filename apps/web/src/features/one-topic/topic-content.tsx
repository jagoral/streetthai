import { phraseGate, stallTopic, type TopicSummary } from "@streetthai/content";
import { ordersOfDishes } from "@streetthai/content/phrase-pages";
import { Link, useRouteContext } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { actionClassName } from "../../components/action-class.ts";
import { LockIcon } from "../../components/lock-icon.tsx";
import { useHere } from "../../lib/came-from.tsx";
import { useOpener } from "../../lib/focus-return.ts";
import { rowGate } from "../lines/line-gate.ts";
import { LinesMark, hiddenForLines } from "../lines/lines-mark.tsx";
import type { StoredLine } from "../lines/row-line.ts";
import { LineList } from "../phrases-place/line-list.tsx";
import { LinkRow } from "../phrases-place/link-row.tsx";
import { passPrice } from "../phrases-place/phrases-words.ts";
import { practicesOf } from "../phrases-place/practices.ts";
import { RowPicture, RowSetPicture } from "../phrases-place/row-pictures.tsx";
import type { PhrasesPlace } from "../phrases-place/use-phrases-place.ts";
import { passHeading } from "../phrases/pass-heading.ts";
import { pricesTopic } from "../price-drill/prices-words.ts";
import { PlacePart } from "../three-places/place-parts.tsx";
import { CultureNotes } from "../topics/culture-notes.tsx";
import { emergencyNote, emergencyPhrases, emergencyTitle } from "../topics/emergency.ts";
import { buildUpKey, buildUpLink, buildUpName, seePass } from "../topics/topic-words.ts";
import { countSetWords } from "../words/set-words.ts";
import { LockedLines } from "./locked-lines.tsx";
import { linesOfTopic, moreLines, yoursAlready } from "./topic-lines.ts";

export interface TopicContentProps {
  topic: TopicSummary;
  place: PhrasesPlace;
  /** Its free lines, which the page brought with it. */
  brought: readonly StoredLine[];
  /** What brings its lines into the talks, where it stands in the page. */
  action?: ReactNode;
}

/**
 * Everything in a Topic under its title: its story and what to know about the country, the lines that the Learner has
 * already, and the others by Scene. Without the Thailand Pass those can be read in English, and each Scene has one lock.
 */
export function TopicContent({ topic, place, brought, action }: TopicContentProps) {
  const { content } = useRouteContext({ from: "__root__" });
  const { access, lines, phrases } = place;
  const gate = phraseGate(topic, access);
  const isOpen = gate === "open";
  const from = topic.title;
  const isYours = (id: string) => {
    const phrase = phrases.get(id);
    return (
      lines.taught.has(id) && phrase !== undefined && rowGate(phrase, access, lines) === "open"
    );
  };
  const { yours, groups } = linesOfTopic(topic, isYours);
  const emergency = emergencyPhrases(topic, content.phrases).map(({ id }) => id);
  const more = groups
    .flatMap((group) => group.phrases)
    .filter(({ id }) => ordersOfDishes[id] === undefined).length;
  const list = { place, from, brought, search: { list: "topic" } } as const;
  return (
    <div data-settled={place.isSettled} className={hiddenForLines}>
      <LinesMark />
      {emergency.length > 0 && (
        <PlacePart title={emergencyTitle}>
          {!isOpen && <p className="text-ui-note text-muted-foreground">{emergencyNote}</p>}
          <LineList
            ids={emergency}
            place={place}
            from={from}
            brought={brought}
            search={helpPlace}
          />
        </PlacePart>
      )}
      <p className="max-w-160 pt-3 text-ui-lead text-balance">{topic.story}</p>
      <CultureNotes notes={topic.cultureNotes} className="max-w-160 pt-4" />
      {action}
      {yours.length > 0 && (
        <PlacePart title={yoursAlready}>
          <LineList ids={yours} {...list} />
        </PlacePart>
      )}
      {gate === "locked" && more > 0 && (
        <PassOffer topic={topic} count={more} freeDays={place.freeDays} />
      )}
      <div className="snug:grid snug:grid-cols-2 snug:gap-x-12">
        {groups.map(({ title, buildUps, phrases: others }) => (
          <PlacePart
            key={title}
            title={title}
            sign={
              gate === "locked" && <LockIcon className="size-4.5 shrink-0 text-muted-foreground" />
            }
            className="pt-6.5"
          >
            {buildUps.length > 0 && (
              <ul aria-label="Build a sentence">
                {buildUps.map((buildUp) => (
                  <LinkRow
                    key={buildUp.id}
                    name={buildUpKey(buildUp)}
                    from={from}
                    way={buildUpLink(buildUp, gate === "locked")}
                    title={buildUpName(buildUp)}
                    detail={`In ${buildUp.tones.male.length} steps${gate === "locked" ? ", with the Thailand Pass" : ""}`}
                  />
                ))}
              </ul>
            )}
            {isOpen ? (
              <LineList ids={others.map(({ id }) => id)} {...list} />
            ) : (
              <LockedLines phrases={others} from={from} isLocked={gate === "locked"} />
            )}
          </PlacePart>
        ))}
      </div>
      <WordsAndPractice topic={topic} place={place} />
    </div>
  );
}

interface PassOfferProps extends Pick<PhrasesPlace, "freeDays"> {
  topic: TopicSummary;
  /** How many lines the Thailand Pass opens here. */
  count: number;
}

function PassOffer({ topic: { id, title }, count, freeDays }: PassOfferProps) {
  const { focusReturn } = useRouteContext({ from: "__root__" });
  return (
    <PlacePart title={moreLines(count)} className="pt-6.5">
      <p className="max-w-140 pt-0.5 pb-3.5 text-ui-note text-balance text-muted-foreground">
        {`${passHeading}: ${passPrice(freeDays)}`}
      </p>
      <Link
        to="/plans"
        search={{ topic: id }}
        state={useHere(title)}
        {...useOpener(focusReturn, "see-pass")}
        className={`${actionClassName} bg-primary text-primary-foreground lg:w-fit lg:px-8`}
      >
        {seePass}
      </Link>
    </PlacePart>
  );
}

type WordsAndPracticeProps = Pick<TopicContentProps, "topic" | "place">;

function WordsAndPractice({ topic: { id, title }, place: { listAccess } }: WordsAndPracticeProps) {
  const { content } = useRouteContext({ from: "__root__" });
  const practices = practicesOf(content).filter((practice) => practicesIn[id] === practice.id);
  const sets = content.wordSets.filter(({ topicId }) => topicId === id);
  if (practices.length === 0 && sets.length === 0) return null;
  return (
    <PlacePart title="Words and practice" className="pt-6.5">
      <ul>
        {practices.map((practice) => (
          <LinkRow
            key={practice.id}
            name={practice.id}
            from={title}
            way={practice.way}
            picture={<RowPicture topic={practice.picture} />}
            title={practice.title}
            detail={practice.detail}
          />
        ))}
        {sets.map((set) => (
          <LinkRow
            key={set.id}
            name={`set/${set.id}`}
            from={title}
            way={{ to: "/phrases/words/$id", params: { id: set.id } }}
            picture={<RowSetPicture setId={set.id} />}
            title={set.title}
            detail={countSetWords(set)}
            isLocked={phraseGate(set, listAccess) === "locked"}
          />
        ))}
      </ul>
    </PlacePart>
  );
}

/** The exercise that belongs to a Topic. */
const practicesIn: Readonly<Partial<Record<string, string>>> = {
  [pricesTopic]: "prices",
  [stallTopic]: "stall",
};
const helpPlace = { place: "help" } as const;
