import type { TopicSummary, WordSetSummary } from "@streetthai/content";
import { Link, useHydrated } from "@tanstack/react-router";
import { useState } from "react";
import type { ListAccess } from "../../billing/last-access.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { DeviceMarks, hiddenForAccess } from "../../components/device-marks.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import type { FocusReturn } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { ListSection } from "../topics/topics-tab.tsx";
import { findWords, isNothing } from "./find-words.ts";
import { FoundStatus, FoundWords, type FoundWordsSource } from "./found-words.tsx";
import { SetRow } from "./set-row.tsx";
import { wordsList, wordsTitle } from "./set-words.ts";
import { WordField } from "./word-field.tsx";
import { isPaidSet, manySets, wordSections } from "./word-sections.ts";

export interface WordsScreenProps {
  /** The Word Sets in the order of their Topics. */
  sets: readonly WordSetSummary[];
  topics: readonly Pick<TopicSummary, "id" | "title">[];
  /** The last access this device knew, or `undefined` when it knows nothing: then no set has a lock. */
  access: ListAccess | undefined;
  /** Keeps what the Learner looks for, for the way back from a set. */
  memory: StageMemory;
  source: FoundWordsSource;
  focusReturn: FocusReturn;
  /** Hears a tap on the arrow back. */
  onBack?: () => void;
}

/**
 * Every Word Set on a phone. Sets that need the Thailand Pass have a lock, and open too. When there are many,
 * they stand under their Topics, and a field finds a word in all of them, and in the phrases.
 */
export function WordsScreen({
  sets,
  topics,
  access,
  memory,
  source,
  focusReturn,
  onBack,
}: WordsScreenProps) {
  const [text, setText] = useState(() => memory.findText);
  const hasField = sets.length >= manySets;
  const found = hasField ? findWords({ sets, ...source.content }, text) : undefined;
  const row = (set: WordSetSummary) => (
    <SetRow
      key={set.id}
      set={set}
      isPaid={isPaidSet(set, access)}
      isLocked={isPaidSet(set, access) && access !== undefined}
      list={wordsList}
      focusReturn={focusReturn}
    />
  );
  return (
    <ScreenFrame
      slot="words"
      headerClassName="px-3"
      header={
        <Link
          to="/phrases"
          resetScroll={false}
          onClick={(event) => {
            if (isPlainClick(event)) onBack?.();
          }}
          aria-label="Back to Phrases"
          className={iconButtonClassName}
        >
          <Chevron direction="back" className="size-5.5" />
        </Link>
      }
    >
      <DeviceMarks />
      <div
        data-settled={useHydrated()}
        className={cn("flex flex-1 flex-col px-6 pt-2", hiddenForAccess)}
      >
        <h1 tabIndex={-1} className="text-ui-xl font-medium outline-none">
          {wordsTitle}
        </h1>
        {hasField && (
          <div className="pt-3.5">
            <WordField
              text={text}
              onChange={(next) => {
                memory.findText = next;
                setText(next);
              }}
              onEnter={(field) => field.blur()}
            />
            <FoundStatus found={found} text={text} />
          </div>
        )}
        {found === undefined || isNothing(found) ? (
          wordSections(sets, topics, access).map(({ key, heading, sets: items }) => (
            <ListSection key={key} heading={heading} hasGaps={false}>
              {items.map(row)}
            </ListSection>
          ))
        ) : (
          <div className="-mx-4" onClick={putKeyboardAway}>
            <FoundWords found={found} text={text} source={source}>
              <ul className="@container flex flex-col px-1">{found.sets.map(row)}</ul>
            </FoundWords>
          </div>
        )}
      </div>
    </ScreenFrame>
  );
}

/** A word that plays leaves the focus where it was, and the keyboard would hide half of the words. */
function putKeyboardAway(): void {
  const { activeElement } = document;
  if (activeElement instanceof HTMLInputElement) activeElement.blur();
}
