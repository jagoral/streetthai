import type { DayPart } from "../old-lines/offer.ts";
import {
  phraseGate,
  type PhraseSummary,
  type TopicSummary,
  type Voice,
  type WordSetSummary,
} from "@streetthai/content";
import { Link, useHydrated, useNavigate, useRouter } from "@tanstack/react-router";
import { useId, useRef, useState, type ReactNode, type Ref } from "react";
import { Chevron } from "../../components/chevron.tsx";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { ListAccess } from "../../billing/last-access.ts";
import { asTitle } from "../../lib/as-title.ts";
import { openerIn, useOpener, type FocusReturn } from "../../lib/focus-return.ts";
import { hiddenForPlace } from "../../components/device-marks.tsx";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { StageFrame, headingTop } from "../../stage/stage-frame.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { useStageScroll } from "../../stage/stage-scroll.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { conversationTopic, helloTopic, stallTopic } from "@streetthai/content";
import { ConversationAgainRow, ConversationRow } from "../conversation/conversation-row.tsx";
import { StallRow } from "../stall/stall-row.tsx";
import { BuildUpRow } from "../build-up/build-up-row.tsx";
import { OpenedTitle } from "../phrases/opened-title.tsx";
import { PhraseWarning } from "../phrases/phrase-warning.tsx";
import { nameInList, warningOf } from "../phrases/phrase-warnings.ts";
import { lockedLabel, type RowCard } from "../phrases/phrase-row.tsx";
import { PricesLine } from "../price-drill/prices-row.tsx";
import { SetRow } from "../words/set-row.tsx";
import { countSets, wordsTitle } from "../words/set-words.ts";
import { BestLine, useBestLine, type BestLineSource } from "./best-line.tsx";
import { CultureNotes } from "./culture-notes.tsx";
import { emergencyNote, emergencyTitle } from "./emergency.ts";
import { FinishedNote } from "./finished-note.tsx";
import type { StrokeLook } from "./line-strokes.tsx";
import { doneIds, progressIn } from "./opened-phrases.ts";
import type { Places } from "./places.ts";
import { RepeatLink } from "./repeat-link.tsx";
import { pressAct, topicAct } from "./topic-act.ts";
import { NotOpenedLine } from "./not-opened-line.tsx";
import { linkOf, quietActClassName } from "./topic-act-link.ts";
import { TopicActWords } from "./topic-act-words.tsx";
import { TopicPicture } from "./topic-picture.tsx";
import { TopicSize } from "./topic-size.tsx";
import { buildUpKey, phrasesOf, seePass } from "./topic-words.ts";

export interface TopicStageProps {
  topic: TopicSummary;
  /** All Topics. A finished one leads on into the next. */
  topics: readonly TopicSummary[];
  /** The Word Sets of the Topic. They stand right of its Scenes, or under them. */
  sets: readonly WordSetSummary[];
  /** The free phrases that call for help, at the top of the Topic about it. */
  emergency?: readonly PhraseSummary[];
  /** Whether the Topic leads to Listen to prices. */
  hasPrices?: boolean;
  /** The card of the best-known phrase, once it is loaded. */
  best: RowCard | undefined;
  /** The card of a phrase of the Topic, once it is loaded. */
  cardOf: (id: string) => RowCard | undefined;
  /** Whether that card may come soon, and how to ask for it again. */
  cards: BestLineSource["cards"];
  access: ListAccess | undefined;
  places: Places;
  audio: AudioPlayer;
  voice: Voice;
  /** Where the Learner is in the program of today, which says when this Topic comes. */
  dayPart?: DayPart;
  /** Hears that Learn goes on with the Topic, from this phrase. */
  onStart: (phrase: PhraseSummary) => void;
  memory: StageMemory;
  focusReturn: FocusReturn;
  motion?: RideMotion | undefined;
}

/**
 * A Topic on a desktop stage: its story beside the line it is best known by, its culture notes, and its
 * Scenes side by side. Space plays the best-known line, Enter makes Learn go on with this Topic, and a
 * click on a phrase opens it and plays it. In a locked Topic nothing plays, and every way on leads to the
 * Thailand Pass. On the way back the focus is on what led away, and on any other way here nowhere on the
 * stage. Key it by the Topic.
 */
export function TopicStage({
  topic,
  topics,
  sets,
  emergency = [],
  hasPrices = false,
  best: card,
  cardOf,
  cards,
  access,
  places,
  audio,
  voice,
  dayPart,
  onStart,
  memory,
  focusReturn,
  motion,
}: TopicStageProps) {
  const window = useStageWindow();
  const wordsHeading = useRef<HTMLHeadingElement>(null);
  const navigate = useNavigate();
  const gate = phraseGate(topic, access);
  const settled = useHydrated();
  const line = gate === "open" ? card?.lines[voice] : undefined;
  const best = useBestLine({ audio, line, cards, motion });
  const open = topicAct({ topic, topics, gate, access, places, dayPart });
  const act =
    gate === "locked"
      ? ({ to: "/plans", search: { topic: topic.id } } as const)
      : open !== undefined
        ? linkOf(open)
        : undefined;
  const opened = doneIds(places);
  const list = phrasesOf(topic.id);
  const router = useRouter();
  useState(() => {
    const visit = router.latestLocation.state.key;
    if (memory.backTo !== list && memory.visits.get(list) !== visit) focusReturn.forget(list);
    memory.visits.set(list, visit);
  });
  const actName = openerIn(list, gate === "locked" ? "pass" : "start");
  const leadsTo = open?.leadsTo === "phrase" ? openerIn(list, open.phrase.id) : undefined;
  const actOpener = useOpener(focusReturn, actName, leadsTo);
  useStageKeys({
    " ": gate === "open" ? best?.playback.toggle : undefined,
    Enter:
      act &&
      (() => {
        focusReturn.opened(actName, leadsTo);
        pressAct(open, onStart);
        void navigate(act);
      }),
  });

  const row = ({ id, meaning }: RowPhrase) => {
    if (gate === "unknown") {
      return <span className={rowClassName}>{asTitle(meaning)}</span>;
    }
    const opener = openerIn(phrasesOf(topic.id), id);
    return gate === "locked" ? (
      <Link
        to="/plans"
        search={{ topic: topic.id }}
        ref={(element) => focusReturn.returnFocus(opener, element)}
        onClick={() => focusReturn.opened(opener)}
        aria-label={lockedLabel(meaning)}
        className={cn(rowClassName, linkClassName)}
      >
        {asTitle(meaning)}
      </Link>
    ) : (
      <OpenRow
        phrase={{ id, meaning }}
        isOpened={opened.has(id)}
        list={list}
        focusReturn={focusReturn}
        memory={memory}
      />
    );
  };

  return (
    <StageFrame
      fades
      scroller={useStageScroll(phrasesOf(topic.id), memory)}
      foot={
        <div
          data-settled={settled}
          className={cn("flex h-16 items-center gap-3.5", hiddenForPlace)}
        >
          {act !== undefined && (
            <>
              <Link
                {...act}
                ref={actOpener.ref}
                onClick={(event) => {
                  actOpener.onClick(event);
                  pressAct(open, onStart);
                }}
                aria-label={open?.name}
                aria-keyshortcuts="Enter"
                className={cn(
                  "flex min-h-16 items-center rounded-full px-10 text-ui-lead-lg font-medium transition-[scale,background-color] duration-120 ease-settle active:scale-98 motion-reduce:active:scale-100",
                  open === undefined
                    ? "bg-primary text-primary-foreground"
                    : `${quietActClassName} hover:bg-muted`,
                )}
              >
                {open === undefined ? seePass : <TopicActWords act={open} />}
              </Link>
              <KeyHint>Enter</KeyHint>
              {open?.repeat && (
                <span className="ml-4 min-w-0">
                  <RepeatLink repeat={open.repeat} list={list} focusReturn={focusReturn} />
                </span>
              )}
            </>
          )}
        </div>
      }
    >
      <div style={{ height: `${headingTop(window) / 16}rem` }} className="shrink-0" />
      <div className="grid shrink-0 gap-x-7 gap-y-6 roomy:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]">
        <div className="flex flex-wrap items-start gap-6">
          <TopicPicture topic={topic.id} drawing="large" className="size-[160px] rounded-[32px]" />
          <div className="min-w-[min(100%,15rem)] flex-1">
            <p className="flex flex-wrap items-center gap-x-3.5 text-ui-sm text-muted-foreground grand:text-ui-md">
              <TopicSize topic={topic} gate={gate} progress={progressIn(topic, places)} />
              {sets.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    wordsHeading.current?.scrollIntoView({ block: "start" });
                    wordsHeading.current?.focus({ preventScroll: true });
                  }}
                  className="-my-2 flex items-center gap-1 py-2 text-ui-lead font-medium text-foreground underline underline-offset-4 roomy:hidden"
                >
                  {countSets(sets, "word set")}
                  <Chevron direction="down" className="size-4.5" />
                </button>
              )}
            </p>
            <h2 className="pt-1 text-ui-xl font-medium text-balance grand:text-ui-xl-wide">
              {topic.title}
            </h2>
            <p className="pt-2.5 text-ui-lead text-pretty grand:text-ui-lead-lg">{topic.story}</p>
            <NotOpenedLine
              notOpened={open?.notOpened ?? []}
              onOpen={(id) => {
                focusReturn.opened(openerIn(list, "not-opened"));
                memory.playNext(id);
              }}
            />
            {open?.isAllFinished === true && (
              <FinishedNote
                topics={topics}
                hasPaidAccess={access?.hasPaidAccess}
                title="p"
                className="pt-4"
                titleClassName="text-ui-lead font-medium grand:text-ui-lead-lg"
                textClassName="pt-0.5 text-ui-md"
              />
            )}
          </div>
        </div>
        <BestLine
          topic={topic}
          voice={voice}
          look={stageStrokes}
          best={gate === "open" ? best : undefined}
          locked={gate !== "open"}
          className="gap-4 self-start pt-1 roomy:pt-3.25"
          wordsClassName="min-h-6 text-ui-note leading-5.5 grand:text-ui-lead"
          hint={
            <span className="ml-1.5">
              <KeyHint>Space</KeyHint>
            </span>
          }
        />
      </div>
      {emergency.length > 0 && (
        <div className="shrink-0 pt-7">
          <SceneColumn
            title={emergencyTitle}
            detail={gate === "open" ? undefined : emergencyNote}
            className="grid grid-cols-2 gap-x-12"
          >
            {emergency.map((phrase) => (
              <li key={phrase.id}>
                <OpenRow
                  phrase={phrase}
                  isOpened={opened.has(phrase.id)}
                  list={list}
                  focusReturn={focusReturn}
                  memory={memory}
                />
              </li>
            ))}
          </SceneColumn>
        </div>
      )}
      <CultureNotes
        notes={topic.cultureNotes}
        className="-mx-4 shrink-0 pt-6.5 snug:grid-cols-[calc(50%-0.625rem)_minmax(0,1fr)]"
      />
      {topic.id === helloTopic && (
        <ConversationAgainRow name={openerIn(phrasesOf(topic.id), "conversation")} />
      )}
      {topic.id === conversationTopic && (
        <ConversationRow
          name={openerIn(phrasesOf(topic.id), "conversation")}
          cardOf={cardOf}
          voice={voice}
        />
      )}
      {topic.id === stallTopic && (
        <StallRow name={openerIn(phrasesOf(topic.id), "stall")} met={opened} />
      )}
      {hasPrices && (
        <PricesLine
          access={access}
          list={phrasesOf(topic.id)}
          search={{ topic: topic.id }}
          focusReturn={focusReturn}
          className="mt-8 -ml-4"
        />
      )}
      <div
        className={cn(
          "grid shrink-0 gap-x-7 gap-y-12 pb-16",
          hasPrices ? "pt-6" : "pt-7.5",
          sets.length > 0 && "roomy:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]",
        )}
      >
        <div
          className={cn(
            "grid grid-cols-2 content-start gap-x-12 gap-y-7.5",
            topic.scenes.length === 3 && "snug:grid-cols-3",
            topic.scenes.length === 3 && sets.length > 0 && "roomy:grid-cols-2",
            sets.length > 0 && "roomy:pr-6",
          )}
        >
          {topic.scenes.map(({ id, title, phrases, buildUps }) => (
            <SceneColumn
              key={id}
              title={title}
              className={cn("flex flex-col", gate !== "open" && "text-muted-foreground")}
              first={
                buildUps.length > 0 && (
                  <ul className="-mx-4 flex flex-col gap-2 pt-1 pb-2">
                    {buildUps.map((buildUp) => (
                      <BuildUpRow
                        key={buildUp.id}
                        buildUp={buildUp}
                        gate={gate}
                        opener={openerIn(phrasesOf(topic.id), buildUpKey(buildUp))}
                        focusReturn={focusReturn}
                      />
                    ))}
                  </ul>
                )
              }
            >
              {phrases.map((phrase) => (
                <li key={phrase.id}>{row(phrase)}</li>
              ))}
            </SceneColumn>
          ))}
        </div>
        {sets.length > 0 && (
          <SceneColumn
            title={wordsTitle}
            headingRef={wordsHeading}
            detail={countSets(sets)}
            className="grid grid-cols-2 gap-x-12 roomy:grid-cols-1 [&>[data-slot=set-row]]:-ml-3"
          >
            {sets.map((set) => (
              <SetRow
                key={set.id}
                set={set}
                isPaid={phraseGate(set, access) === "locked"}
                isLocked={phraseGate(set, access) === "locked"}
                list={phrasesOf(topic.id)}
                from="topic"
                focusReturn={focusReturn}
              />
            ))}
          </SceneColumn>
        )}
      </div>
    </StageFrame>
  );
}

type RowPhrase = Pick<PhraseSummary, "id" | "meaning">;

interface OpenRowProps {
  phrase: RowPhrase;
  /** Whether the Learner has opened it before. */
  isOpened: boolean;
  /** The list of the Topic, which the way back leads to. */
  list: string;
  focusReturn: FocusReturn;
  memory: StageMemory;
}

/** A phrase that a click opens and plays. */
function OpenRow({ phrase: { id, meaning }, isOpened, list, focusReturn, memory }: OpenRowProps) {
  const opener = useOpener(focusReturn, openerIn(list, id));
  return (
    <Link
      to="/phrases/$id"
      params={{ id }}
      ref={opener.ref}
      data-practice=""
      aria-label={
        isOpened || warningOf({ id }) !== undefined
          ? nameInList({ id, meaning }, isOpened)
          : undefined
      }
      onClick={(event) => {
        opener.onClick(event);
        if (isPlainClick(event)) memory.playNext(id);
      }}
      className={cn(rowClassName, linkClassName)}
    >
      <span>
        <OpenedTitle meaning={meaning} isOpened={isOpened} />
        <PhraseWarning phrase={{ id }} />
      </span>
    </Link>
  );
}

const rowClassName = "topic-stage-row";
const linkClassName = "topic-stage-link";

const stageStrokes: StrokeLook = { gap: 28, line: 14, ring: { width: 32, line: 6 } };

interface SceneColumnProps {
  title: string;
  /** What stands between the title and the list, so that all titles of a row start at the same height. */
  first?: ReactNode;
  /** What stands beside the title, in small. */
  detail?: string | undefined;
  headingRef?: Ref<HTMLHeadingElement>;
  /** How the list lays out its rows, and their colour. */
  className: string;
  children: ReactNode;
}

function SceneColumn({ title, first, detail, headingRef, className, children }: SceneColumnProps) {
  const headingId = useId();
  const heading = (
    <h3
      id={headingId}
      ref={headingRef}
      tabIndex={headingRef === undefined ? undefined : -1}
      className={cn(
        "pb-1 text-ui-lead font-medium grand:text-ui-lead-lg",
        headingRef !== undefined && "scroll-mt-10 outline-none",
      )}
    >
      {title}
    </h3>
  );
  return (
    <section aria-labelledby={headingId}>
      {detail === undefined ? (
        heading
      ) : (
        <div className="flex items-baseline gap-3">
          {heading}
          <p className="text-ui-sm text-muted-foreground">{detail}</p>
        </div>
      )}
      {first}
      <ul className={className}>{children}</ul>
    </section>
  );
}
