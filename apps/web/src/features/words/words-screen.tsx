import type { WordSetSummary } from "@streetthai/content";
import { Link, useHydrated } from "@tanstack/react-router";
import { useState } from "react";
import type { ListAccess } from "../../billing/last-access.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { DeviceMarks, hiddenForAccess } from "../../components/device-marks.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { useWayBack } from "../../lib/came-from.tsx";
import type { FocusReturn } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { ListSection } from "../topics/topics-tab.tsx";
import type { FoundWordsSource } from "./found-words.tsx";
import { SetRow } from "./set-row.tsx";
import { wordsList, wordsTitle } from "./set-words.ts";
import { useFinder } from "./use-finder.ts";
import { WordField, putKeyboardAway } from "./word-field.tsx";
import { isPaidSet, manySets, wordSections } from "./word-sections.ts";

export interface WordsScreenProps {
  /** The Word Sets in the order of their groups. */
  sets: readonly WordSetSummary[];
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
 * they stand in groups, and a field finds a word in all of them, and in the phrases.
 */
export function WordsScreen({
  sets,
  access,
  memory,
  source,
  focusReturn,
  onBack,
}: WordsScreenProps) {
  const back = useWayBack({ name: "Phrases", link: { to: "/phrases", resetScroll: false } });
  const [text, setText] = useState(() => memory.findText.words);
  const canFind = sets.length >= manySets;
  const loaded = useFinder(canFind ? source.content : undefined);
  const hasField = canFind && loaded !== "failed";
  const finder = hasField ? loaded : undefined;
  const found = finder?.find(text);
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
          {...back.link}
          onClick={(event) => {
            if (isPlainClick(event)) onBack?.();
          }}
          aria-label={`Back to ${back.name}`}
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
                memory.findText.words = next;
                setText(next);
              }}
              onEnter={(field) => field.blur()}
            />
            {finder && <finder.FoundStatus found={found} text={text} />}
          </div>
        )}
        {finder === undefined || found === undefined || finder.isNothing(found) ? (
          wordSections(sets, access).map(({ key, heading, sets: items }) => (
            <ListSection key={key} heading={heading} hasGaps={false}>
              {items.map(row)}
            </ListSection>
          ))
        ) : (
          <div className="-mx-4" onClick={putKeyboardAway}>
            <finder.FoundWords found={found} text={text} list={wordsList} source={source}>
              <ul className="@container flex flex-col px-1">{found.sets.map(row)}</ul>
            </finder.FoundWords>
          </div>
        )}
      </div>
    </ScreenFrame>
  );
}
