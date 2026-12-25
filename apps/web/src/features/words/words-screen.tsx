import type { WordSetSummary } from "@streetthai/content";
import { Link, useHydrated } from "@tanstack/react-router";
import type { ListAccess } from "../../billing/last-access.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { DeviceMarks, hiddenForAccess } from "../../components/device-marks.tsx";
import { LockIcon } from "../../components/lock-icon.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { openerIn, useOpener, type FocusReturn } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import { accessSections } from "../topics/access-sections.ts";
import { TopicPicture } from "../topics/topic-picture.tsx";
import { ListSection } from "../topics/topics-tab.tsx";
import { countSetWords, wordsList, wordsTitle } from "./set-words.ts";

export interface WordsScreenProps {
  /** The Word Sets in the order of their Topics. */
  sets: readonly WordSetSummary[];
  /** The last access this device knew, or `undefined` when it knows nothing: then no set has a lock. */
  access: ListAccess | undefined;
  focusReturn: FocusReturn;
  /** Hears a tap on the arrow back to Phrases. */
  onBack?: () => void;
}

/**
 * Every Word Set on a phone, the free ones first. Sets that need the Thailand Pass stand under their own
 * heading with a lock, and open too. With paid access all of them stand in one list.
 */
export function WordsScreen({ sets, access, focusReturn, onBack }: WordsScreenProps) {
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
        <h1 className="text-ui-xl font-medium">{wordsTitle}</h1>
        {accessSections(sets, access).map(({ heading, items, isPaid }) => (
          <ListSection key={heading ?? "all"} heading={heading} hasGaps={false}>
            {items.map((set) => (
              <SetRow
                key={set.id}
                set={set}
                isPaid={isPaid}
                isLocked={isPaid && access !== undefined}
                focusReturn={focusReturn}
              />
            ))}
          </ListSection>
        ))}
      </div>
    </ScreenFrame>
  );
}

interface SetRowProps {
  set: WordSetSummary;
  isPaid: boolean;
  /** Whether the app knows that the Learner has no paid access. */
  isLocked: boolean;
  focusReturn: FocusReturn;
}

function SetRow({ set, isPaid, isLocked, focusReturn }: SetRowProps) {
  const opener = useOpener(focusReturn, openerIn(wordsList, set.id));
  return (
    <li data-slot="set-row">
      <Link
        to="/phrases/words/$id"
        params={{ id: set.id }}
        {...opener}
        aria-label={`${set.title}, ${countSetWords(set)}${isLocked ? ", locked" : ""}`}
        className="flex min-h-18 items-center gap-3.5 rounded-3xl py-2 pl-3 transition-colors duration-120 ease-settle wrap-anywhere touch-control active:bg-tab-pill"
      >
        <TopicPicture
          topic={set.id}
          drawing="small"
          className="size-14 rounded-2xl @max-[16rem]:hidden"
        />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={cn("text-ui-lead font-medium", isPaid && "text-muted-foreground")}>
            {set.title}
          </span>
          <span className="text-ui-sm text-muted-foreground">{countSetWords(set)}</span>
        </span>
        <span className="flex size-11 shrink-0 items-center justify-center text-muted-foreground">
          {isLocked ? (
            <LockIcon className="size-4.5" />
          ) : (
            <Chevron direction="forward" className="size-5.5" />
          )}
        </span>
      </Link>
    </li>
  );
}
