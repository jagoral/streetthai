import type { TopicSummary, WordSetSummary } from "@streetthai/content";
import { Link, useNavigate } from "@tanstack/react-router";
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import type { ListAccess } from "../../billing/last-access.ts";
import { Chevron } from "../../components/chevron.tsx";
import { DeviceMarks, hiddenForAccess } from "../../components/device-marks.tsx";
import { cn } from "../../lib/utils.ts";
import { ListPane, ListRow, isPlainClick, useRowSteps } from "../../stage/list-stage.tsx";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { phrasesOf } from "../topics/topic-words.ts";
import { findWords, isNothing } from "./find-words.ts";
import { FoundStatus, FoundWords, type FoundWordsSource } from "./found-words.tsx";
import { SetPicture } from "./set-picture.tsx";
import { countSetWords, wordsList, wordsTitle } from "./set-words.ts";
import { WordField } from "./word-field.tsx";
import { isPaidSet, manySets, wordSections } from "./word-sections.ts";

export interface WordsPaneProps {
  sets: readonly WordSetSummary[];
  topics: readonly Pick<TopicSummary, "id" | "title">[];
  openId: string | undefined;
  /** The last access this device knew, or `undefined` when it knows nothing: then no set has a lock. */
  access: ListAccess | undefined;
  memory: StageMemory;
  /** What a word that was found needs to play. Without it there is no field to find one. */
  source?: FoundWordsSource | undefined;
  /** The Topic that the open set was opened in. Back leads there, and to Phrases without one. */
  topicBehind?: { readonly id: string; readonly title: string } | undefined;
  /**
   * What a click on the open row does beside an offer for its set. Escape belongs to the offer then. Without
   * it a click does nothing.
   */
  onReopen?: (() => void) | undefined;
  /** Keeps every row still, as while a payment runs. */
  waiting?: boolean;
}

/**
 * The Word Sets left of the stage. A click opens a set. While a row here has the focus, Up and Down open the
 * next set, locked ones too. Escape and the arrow go back to where the Learner came from. When there are many
 * sets a field finds a word in all of them; Up and Down then only move the focus through what it found.
 */
export function WordsPane({
  sets,
  topics,
  openId,
  access,
  memory,
  source,
  topicBehind,
  onReopen,
  waiting = false,
}: WordsPaneProps) {
  const navigate = useNavigate();
  const scroller = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const placeBefore = useRef<number>(undefined);
  const [text, setText] = useState(() => memory.findText);
  const hasField = source !== undefined && sets.length >= manySets;
  const found = hasField ? findWords({ sets, ...source.content }, text) : undefined;
  const isFinding = found !== undefined && !isNothing(found);
  const isElsewhere =
    isFinding &&
    ![...found.sets, ...found.words.map(({ set }) => set)].some(({ id }) => id === openId);
  const sections = wordSections(sets, topics, access);
  const rows = sections.flatMap((section) => section.sets);
  const step = useRowSteps(
    rows,
    rows.findIndex(({ id }) => id === openId),
    ({ id }) =>
      void navigate({
        to: "/phrases/words/$id",
        params: { id },
        replace: true,
        resetScroll: false,
      }),
  );
  const back =
    topicBehind === undefined
      ? ({ to: "/phrases", resetScroll: false } as const)
      : ({ to: "/topics/$id", params: { id: topicBehind.id }, resetScroll: false } as const);
  const goBack = (by: "key" | "click") => {
    if (topicBehind === undefined) memory.leftList = { name: "words", by };
    else memory.backTo = phrasesOf(topicBehind.id);
  };
  useEffect(() => {
    if (openId !== undefined) memory.lastOpen.set(wordsList, openId);
  }, [memory, openId]);
  const isOffer = onReopen !== undefined;
  useStageKeys(
    waiting
      ? {}
      : {
          ArrowDown: isFinding ? undefined : () => step(1),
          ArrowUp: isFinding ? undefined : () => step(-1),
          Escape: isOffer
            ? undefined
            : () => {
                goBack("key");
                void navigate(back);
              },
        },
    (key) => key === "Escape" || scroller.current?.contains(document.activeElement) === true,
  );

  const find = (next: string) => {
    if (!isFinding) placeBefore.current = scroller.current?.scrollTop;
    memory.findText = next;
    setText(next);
  };
  const isListed = useRef(!isFinding);
  useLayoutEffect(() => {
    const { current: list } = scroller;
    if (list === null || isListed.current === !isFinding) return;
    isListed.current = !isFinding;
    if (isFinding) list.scrollTop = 0;
    else if (placeBefore.current !== undefined) list.scrollTop = placeBefore.current;
    else list.querySelector("[data-open]")?.scrollIntoView({ block: "center" });
  }, [isFinding]);
  const moveFocus = (event: KeyboardEvent, by: 1 | -1) => {
    const stops = [
      ...(field.current?.querySelectorAll<HTMLElement>("input") ?? []),
      ...(scroller.current?.querySelectorAll<HTMLElement>(
        isFinding ? "a, button" : "[data-open]",
      ) ?? []),
    ];
    const at = stops.findIndex((stop) => stop === document.activeElement);
    event.preventDefault();
    if (at !== -1) stops[at + by]?.focus();
  };
  const row = (set: WordSetSummary) => {
    const isPaid = isPaidSet(set, access);
    return (
      <ListRow
        key={set.id}
        link={{ to: "/phrases/words/$id", params: { id: set.id } }}
        title={set.title}
        detail={countSetWords(set)}
        picture={<SetPicture setId={set.id} className="mr-2.5 size-11 rounded-xl" />}
        open={set.id === openId}
        takesStageKeys={!isFinding}
        tabStop={isFinding || set.id === openId}
        locked={isPaid && access !== undefined}
        quiet={isPaid}
        onOpen={(event) => {
          if (!waiting && set.id !== openId) return;
          event.preventDefault();
          if (!waiting) onReopen?.();
        }}
      />
    );
  };

  return (
    <ListPane
      title={wordsTitle}
      smallTitle
      back={
        <Link
          {...back}
          activeOptions={{ exact: true }}
          aria-label={`Back to ${topicBehind?.title ?? "Phrases"}`}
          aria-keyshortcuts={isOffer ? undefined : "Escape"}
          aria-disabled={waiting}
          onClick={(event) => {
            if (waiting) event.preventDefault();
            else if (isPlainClick(event)) goBack(event.detail === 0 ? "key" : "click");
          }}
          className="flex size-11 shrink-0 items-center justify-center rounded-full transition-colors duration-120 ease-settle hover:bg-muted active:bg-tab-pill"
        >
          <Chevron direction="back" className="size-5.5" />
        </Link>
      }
      hint={isOffer ? undefined : <KeyHint>Esc</KeyHint>}
      field={
        hasField && (
          <>
            <WordField
              ref={field}
              text={text}
              onChange={find}
              onEnter={() => {
                if (isFinding) scroller.current?.querySelector<HTMLElement>("a, button")?.focus();
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") moveFocus(event, 1);
                else if (event.key === "Escape") event.currentTarget.blur();
              }}
            />
            <div className="px-3.5">
              <FoundStatus found={found} text={text} />
            </div>
          </>
        )
      }
      openId={openId}
      memory={memory}
      scroller={scroller}
      keepsFocus={isFinding}
    >
      <DeviceMarks />
      <div
        onKeyDown={(event) => {
          if (!isFinding) return;
          if (event.key === "ArrowDown") moveFocus(event, 1);
          else if (event.key === "ArrowUp") moveFocus(event, -1);
          else if (event.key === "Escape") {
            event.preventDefault();
            field.current?.querySelector("input")?.focus();
          }
        }}
        className={cn("flex shrink-0 flex-col", hiddenForAccess)}
      >
        {isFinding && source !== undefined ? (
          <div data-finding={isElsewhere ? "" : undefined} className="-mx-0.5">
            <FoundWords found={found} text={text} source={source} playsPhrases>
              <div className="flex flex-col px-0.5">{found.sets.map(row)}</div>
            </FoundWords>
          </div>
        ) : (
          sections.map(({ key, heading, sets: items }, index) => (
            <Fragment key={key}>
              {heading !== undefined && (
                <h2
                  className={cn(
                    "shrink-0 px-3.5 pb-1.5 text-ui-sm font-medium text-muted-foreground grand:text-ui-md",
                    index > 0 && "pt-3.5",
                  )}
                >
                  {heading}
                </h2>
              )}
              {items.map(row)}
            </Fragment>
          ))
        )}
      </div>
    </ListPane>
  );
}
