import type { WordSetSummary } from "@streetthai/content";
import { Link, useNavigate } from "@tanstack/react-router";
import { Fragment, useEffect, useRef } from "react";
import type { ListAccess } from "../../billing/last-access.ts";
import { Chevron } from "../../components/chevron.tsx";
import { DeviceMarks, hiddenForAccess } from "../../components/device-marks.tsx";
import { cn } from "../../lib/utils.ts";
import { ListPane, ListRow, isPlainClick, useRowSteps } from "../../stage/list-stage.tsx";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { accessSections } from "../topics/access-sections.ts";
import { phrasesOf } from "../topics/topic-words.ts";
import { SetPicture } from "./set-picture.tsx";
import { countSetWords, wordsList, wordsTitle } from "./set-words.ts";

export interface WordsPaneProps {
  sets: readonly WordSetSummary[];
  openId: string | undefined;
  /** The last access this device knew, or `undefined` when it knows nothing: then no set has a lock. */
  access: ListAccess | undefined;
  memory: StageMemory;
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
 * The Word Sets left of the stage, the free ones first. A click opens a set. While a row here has the focus,
 * Up and Down open the next set, locked ones too. Escape and the arrow go back to where the Learner came from.
 */
export function WordsPane({
  sets,
  openId,
  access,
  memory,
  topicBehind,
  onReopen,
  waiting = false,
}: WordsPaneProps) {
  const navigate = useNavigate();
  const scroller = useRef<HTMLDivElement>(null);
  const sections = accessSections(sets, access);
  const rows = sections.flatMap(({ items }) => items);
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
          ArrowDown: () => step(1),
          ArrowUp: () => step(-1),
          Escape: isOffer
            ? undefined
            : () => {
                goBack("key");
                void navigate(back);
              },
        },
    (key) => key === "Escape" || scroller.current?.contains(document.activeElement) === true,
  );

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
      openId={openId}
      memory={memory}
      scroller={scroller}
    >
      <DeviceMarks />
      <div className={cn("flex shrink-0 flex-col", hiddenForAccess)}>
        {sections.map(({ heading, items, isPaid }, index) => (
          <Fragment key={heading ?? "all"}>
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
            {items.map((set) => (
              <ListRow
                key={set.id}
                link={{ to: "/phrases/words/$id", params: { id: set.id } }}
                title={set.title}
                detail={countSetWords(set)}
                picture={<SetPicture setId={set.id} className="mr-2.5 size-11 rounded-xl" />}
                open={set.id === openId}
                locked={isPaid && access !== undefined}
                quiet={isPaid}
                onOpen={(event) => {
                  if (!waiting && set.id !== openId) return;
                  event.preventDefault();
                  if (!waiting) onReopen?.();
                }}
              />
            ))}
          </Fragment>
        ))}
      </div>
    </ListPane>
  );
}
