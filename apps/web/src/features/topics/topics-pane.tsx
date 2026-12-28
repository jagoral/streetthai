import type { TopicSummary, Voice, WordSetSummary } from "@streetthai/content";
import { Link, useHydrated, useNavigate } from "@tanstack/react-router";
import { Fragment, useLayoutEffect, useRef, type RefObject } from "react";
import type { ListAccess } from "../../billing/last-access.ts";
import { DeviceMarks, hiddenForAccess } from "../../components/device-marks.tsx";
import { WarningIcon } from "../../components/warning-icon.tsx";
import { cn } from "../../lib/utils.ts";
import { ListPane, ListRow, useRowSteps } from "../../stage/list-stage.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import {
  answersDetail,
  opensLaterThan,
  answersLabel,
  answersPicture,
  answersTitle,
} from "../answer-drill/answers-words.ts";
import { Bookmark } from "../saved/bookmark.tsx";
import {
  pricesDetail,
  pricesLabel,
  pricesPicture,
  pricesTitle,
} from "../price-drill/prices-words.ts";
import { savedLabel } from "../saved/saved-link.tsx";
import { savedTitle } from "../saved/saved-words.ts";
import { SetPicture } from "../words/set-picture.tsx";
import { useFindInPane } from "../words/find-in-pane.tsx";
import type { FoundWordsSource } from "../words/found-words.tsx";
import { useFinder } from "../words/use-finder.ts";
import { isPaidSet, manySets } from "../words/word-sections.ts";
import { countSetWords, countSetsAndFree, wordsTitle } from "../words/set-words.ts";
import { passNotice } from "./pass-notice.ts";
import { accessSections } from "./access-sections.ts";
import { isBegun, metIds, progressIn, rowWords } from "./opened-phrases.ts";
import type { Places } from "./places.ts";
import { TopicPicture } from "./topic-picture.tsx";
import { TopicRowLine } from "./topic-row-line.tsx";
import { countWords, phrasesIn } from "./topic-words.ts";
import { WayRow } from "./way-row.tsx";

export interface TopicsPaneProps {
  topics: readonly TopicSummary[];
  openId: string | undefined;
  voice: Voice;
  /** The last access this device knew, or `undefined` when it knows nothing: then no Topic has a lock. */
  access: ListAccess | undefined;
  places: Places;
  memory: StageMemory;
  /** How many phrases are saved. The row that opens Saved shows from the first one on. */
  savedCount?: number | undefined;
  /** The Word Sets. The row that opens them shows from the first one on. */
  sets: readonly WordSetSummary[];
  /** What the field over the list needs. Without it there is no field. */
  source?: FoundWordsSource | undefined;
  /** Whether the way back to the list shows again what the Learner looked for. */
  keepsText?: boolean;
  /** Whether there are prices, and so the row that opens Listen to prices. */
  hasPrices: boolean;
  /** Whether there are answers, and so the row that opens Listen to answers. */
  hasAnswers: boolean;
  /** What a click on the open row does. Without it nothing happens. */
  onReopen?: (() => void) | undefined;
  /** Keeps every row still, as while a payment runs. */
  waiting?: boolean;
}

/**
 * The Topics left of the stage. A click opens a Topic and adds a step to Back. Up and Down open the next
 * one and replace the address, locked ones too. The rows that open Saved, the Word Sets,
 * Listen to prices and Listen to answers stand first, and the arrow keys pass them by. A field over them finds
 * a Topic, a phrase, a word or a dish.
 */
export function TopicsPane({
  topics,
  openId,
  voice,
  access,
  places,
  memory,
  savedCount = 0,
  sets,
  hasPrices,
  hasAnswers,
  source,
  keepsText = false,
  onReopen,
  waiting = false,
}: TopicsPaneProps) {
  const navigate = useNavigate();
  const scroller = useRef<HTMLDivElement>(null);
  const finder = useFinder(sets.length >= manySets ? source?.content : undefined);
  const { text, found, isFinding, field, onListKey } = useFindInPane({
    list: "phrases",
    first: keepsText ? memory.findText.phrases : "",
    sets,
    source,
    finder,
    memory,
    scroller,
  });
  const hasWays = savedCount > 0 || sets.length > 0 || hasPrices || hasAnswers;
  const ways = useWaysPlace(scroller, savedCount > 0, memory);
  const sections = accessSections(topics, access);
  const rows = sections.flatMap((section) => section.items);
  const notice = passNotice(access);
  const settled = useHydrated();

  const step = useRowSteps(
    rows,
    rows.findIndex(({ id }) => id === openId),
    ({ id }) =>
      void navigate({ to: "/topics/$id", params: { id }, replace: true, resetScroll: false }),
  );
  useStageKeys(waiting || isFinding ? {} : { ArrowDown: () => step(1), ArrowUp: () => step(-1) });

  return (
    <ListPane
      title="Phrases"
      field={field}
      keepsFocus={isFinding}
      openId={openId}
      memory={memory}
      scroller={scroller}
      notice={
        notice === null ? undefined : (
          <div
            className={cn(
              "flex min-h-11 justify-between gap-x-2",
              notice.isWarning ? "flex-col items-start" : "items-center",
            )}
          >
            <p
              className={cn(
                "flex items-start gap-2.5",
                notice.isWarning
                  ? "text-ui-note font-medium"
                  : "max-w-46 text-ui-sm snug:text-ui-note grand:max-w-none",
              )}
            >
              {notice.isWarning && <WarningIcon className="size-5 shrink-0" />}
              <span className="min-w-0 flex-1">{notice.text}</span>
            </p>
            <Link
              to={notice.to}
              className="flex min-h-11 shrink-0 items-center text-ui-note font-medium underline underline-offset-4"
            >
              {notice.action}
            </Link>
          </div>
        )
      }
    >
      <DeviceMarks />
      {isFinding && found !== undefined && source !== undefined && typeof finder === "object" ? (
        <div
          onKeyDown={onListKey}
          className={cn("-mx-0.5 flex shrink-0 flex-col", hiddenForAccess)}
        >
          <finder.FoundWords found={found} text={text} list="phrases" source={source} playsPhrases>
            <div className="flex flex-col px-0.5">
              {found.sets.map((set) => {
                const isPaid = isPaidSet(set, access);
                return (
                  <ListRow
                    key={set.id}
                    link={{ to: "/phrases/words/$id", params: { id: set.id } }}
                    title={set.title}
                    detail={countSetWords(set)}
                    picture={<SetPicture setId={set.id} className="mr-2.5 size-11 rounded-xl" />}
                    open={false}
                    takesStageKeys={false}
                    tabStop
                    locked={isPaid && access !== undefined}
                    quiet={isPaid}
                    onOpen={(event) => {
                      if (waiting) event.preventDefault();
                    }}
                  />
                );
              })}
            </div>
          </finder.FoundWords>
        </div>
      ) : (
        <>
          {hasWays && (
            <ul ref={ways} className="shrink-0">
              {savedCount > 0 && (
                <WayRow
                  name="saved"
                  link={{ to: "/saved" }}
                  label={savedLabel(savedCount)}
                  lead={<Bookmark saved className="-mr-0.5 -ml-0.75 size-4.5" />}
                  title={savedTitle}
                  count={savedCount}
                  waiting={waiting}
                />
              )}
              {sets.length > 0 && (
                <WayRow
                  name="words"
                  link={{ to: "/phrases/words" }}
                  label={`${wordsTitle}. ${countSetsAndFree(sets, access)}`}
                  lead={<SetPicture setId="words" className="mr-1 size-[44px] rounded-[12px]" />}
                  title={wordsTitle}
                  detail={countSetsAndFree(sets, access)}
                  waiting={waiting}
                />
              )}
              {hasPrices && (
                <WayRow
                  name="prices"
                  link={{ to: "/prices" }}
                  label={pricesLabel(access)}
                  lead={
                    <TopicPicture
                      topic={pricesPicture}
                      drawing="small"
                      className="mr-1 size-[44px] rounded-[12px]"
                    />
                  }
                  title={pricesTitle}
                  detail={pricesDetail(access)}
                  waiting={waiting}
                />
              )}
              {hasAnswers && (
                <WayRow
                  name="answers"
                  link={{ to: "/answers" }}
                  label={answersLabel(access, metIds(places).size)}
                  lead={
                    <TopicPicture
                      topic={answersPicture}
                      drawing="small"
                      className="mr-1 size-[44px] rounded-[12px]"
                    />
                  }
                  title={answersTitle}
                  detail={answersDetail(access, metIds(places).size)}
                  hasArrow={!opensLaterThan(metIds(places).size)}
                  waiting={waiting}
                />
              )}
            </ul>
          )}
          <div data-settled={settled} className={cn("flex shrink-0 flex-col", hiddenForAccess)}>
            {topics.length === 0 && (
              <p className="px-3.5 text-ui-md text-muted-foreground">No phrases yet.</p>
            )}
            {sections.map(({ heading, items: inSection, isPaid }, index) => (
              <Fragment key={heading ?? "all"}>
                {heading !== undefined && (
                  <h2
                    className={cn(
                      "shrink-0 px-3.5 pb-1.5 text-ui-sm font-medium text-muted-foreground grand:text-ui-md",
                      index > 0 ? "pt-3.5" : hasWays ? "pt-3" : "pt-1",
                    )}
                  >
                    {heading}
                  </h2>
                )}
                {inSection.map((topic) => (
                  <ListRow
                    key={topic.id}
                    link={{ to: "/topics/$id", params: { id: topic.id } }}
                    title={topic.title}
                    picture={
                      <TopicPicture
                        topic={topic.id}
                        drawing="small"
                        className="mr-1 size-[44px] rounded-[12px]"
                      />
                    }
                    count={{
                      number:
                        !isPaid && isBegun(progressIn(topic, places))
                          ? undefined
                          : phrasesIn(topic),
                      words: isPaid
                        ? countWords(topic)
                        : rowWords(topic, progressIn(topic, places)),
                    }}
                    tune={
                      isPaid ? undefined : (
                        <span className="block pt-1">
                          <TopicRowLine
                            topic={topic}
                            voice={voice}
                            progress={progressIn(topic, places)}
                          />
                        </span>
                      )
                    }
                    open={topic.id === openId}
                    locked={isPaid && access !== undefined}
                    quiet={isPaid}
                    onOpen={(event) => {
                      if (!waiting && topic.id !== openId) return;
                      event.preventDefault();
                      if (!waiting) onReopen?.();
                    }}
                  />
                ))}
              </Fragment>
            ))}
          </div>
        </>
      )}
    </ListPane>
  );
}

/**
 * Keeps the list in its place when the row of Saved comes or goes. When the Learner comes back from Saved,
 * the Word Sets, Listen to prices or Listen to answers, the row that opened them gets the focus, or the open row when that one is
 * gone. After a key it also scrolls into sight, with its focus ring.
 */
function useWaysPlace(
  scroller: RefObject<HTMLElement | null>,
  hasSaved: boolean,
  memory: StageMemory,
): RefObject<HTMLUListElement | null> {
  const row = useRef<HTMLUListElement>(null);
  const height = useRef<number | undefined>(undefined);

  useLayoutEffect(() => {
    const { current: list } = scroller;
    const before = height.current;
    height.current = row.current?.offsetHeight ?? 0;
    if (list === null || before === undefined || list.scrollTop === 0) return;
    list.scrollTop += height.current - before;
  }, [hasSaved, scroller]);

  useLayoutEffect(() => {
    const { leftList } = memory;
    if (leftList === undefined) return;
    queueMicrotask(() => {
      memory.leftList = undefined;
    });
    const way = row.current?.querySelector<HTMLElement>(`[data-way="${leftList.name}"]`);
    const target = way ?? scroller.current?.querySelector<HTMLElement>("[data-open]");
    target?.focus({ preventScroll: leftList.by === "click" });
  }, [memory, scroller]);

  return row;
}
