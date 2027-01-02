import type { WordSetSummary } from "@streetthai/content";
import { Link, linkOptions, useNavigate } from "@tanstack/react-router";
import { Fragment, useEffect, useRef } from "react";
import type { ListAccess } from "../../billing/last-access.ts";
import { Chevron } from "../../components/chevron.tsx";
import { DeviceMarks, hiddenForAccess } from "../../components/device-marks.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { useWayBack } from "../../lib/came-from.tsx";
import { cn } from "../../lib/utils.ts";
import { ListPane, ListRow, isPlainClick, useRowSteps } from "../../stage/list-stage.tsx";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { phrasesOf } from "../topics/topic-words.ts";
import { useFindInPane } from "./find-in-pane.tsx";
import type { FoundWordsSource } from "./found-words.tsx";
import type { PhraseBehind } from "./phrase-words.ts";
import { SetPicture } from "./set-picture.tsx";
import { countSetWords, wordsList, wordsTitle } from "./set-words.ts";
import { useFinder } from "./use-finder.ts";
import { isPaidSet, manySets, wordSections } from "./word-sections.ts";

export interface WordsPaneProps {
  sets: readonly WordSetSummary[];
  openId: string | undefined;
  /** The last access this device knew, or `undefined` when it knows nothing: then no set has a lock. */
  access: ListAccess | undefined;
  memory: StageMemory;
  /** What a word that was found needs to play. Without it there is no field to find one. */
  source?: FoundWordsSource | undefined;
  /** The phrase that the open set was opened on. Back leads there. */
  phraseBehind?: PhraseBehind | undefined;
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
  openId,
  access,
  memory,
  source,
  phraseBehind,
  topicBehind,
  onReopen,
  waiting = false,
}: WordsPaneProps) {
  const navigate = useNavigate();
  const scroller = useRef<HTMLDivElement>(null);
  const finder = useFinder(sets.length >= manySets ? source?.content : undefined);
  const { text, found, isFinding, field, onListKey } = useFindInPane({
    list: wordsList,
    first: memory.findText.words,
    sets,
    source,
    finder,
    memory,
    scroller,
  });
  const isElsewhere =
    isFinding &&
    found !== undefined &&
    ![...found.sets, ...found.words.map(({ set }) => set)].some(({ id }) => id === openId);
  const sections = wordSections(sets, access);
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
  const back = useWayBack(wayBack(phraseBehind, topicBehind));
  const goBack = (by: "key" | "click") => {
    if (phraseBehind !== undefined) memory.returnsTo = { id: phraseBehind.id, step: undefined };
    else if (topicBehind === undefined) memory.leftList = { name: "words", by };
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
                void navigate(back.link);
              },
        },
    (key) => key === "Escape" || scroller.current?.contains(document.activeElement) === true,
  );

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
          {...back.link}
          activeOptions={{ exact: true }}
          aria-label={`Back to ${back.name}`}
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
      field={field}
      openId={openId}
      memory={memory}
      scroller={scroller}
      keepsFocus={isFinding}
    >
      <DeviceMarks />
      <div onKeyDown={onListKey} className={cn("flex shrink-0 flex-col", hiddenForAccess)}>
        {isFinding && found !== undefined && source !== undefined && typeof finder === "object" ? (
          <div data-finding={isElsewhere ? "" : undefined} className="-mx-0.5">
            <finder.FoundWords
              found={found}
              text={text}
              list={wordsList}
              source={source}
              playsPhrases
            >
              <div className="flex flex-col px-0.5">{found.sets.map(row)}</div>
            </finder.FoundWords>
          </div>
        ) : (
          sections.map(({ key, heading, sets: items }, index) => (
            <Fragment key={key}>
              {heading !== undefined && (
                <h2
                  className={cn(
                    "shrink-0 px-3.5 pb-1.5 text-ui-sm font-medium text-muted-foreground grand:text-ui-md",
                    index > 0 ? "pt-3.5" : field && "pt-2",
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

/** Where Escape and the arrow lead. */
function wayBack(phrase: PhraseBehind | undefined, topic: WordsPaneProps["topicBehind"]) {
  if (phrase !== undefined) {
    return {
      name: asTitle(phrase.meaning),
      link: linkOptions({ to: "/phrases/$id", params: { id: phrase.id }, resetScroll: false }),
    };
  }
  if (topic !== undefined) {
    return {
      name: topic.title,
      link: linkOptions({ to: "/topics/$id", params: { id: topic.id }, resetScroll: false }),
    };
  }
  return { name: "Phrases", link: linkOptions({ to: "/phrases", resetScroll: false }) };
}
