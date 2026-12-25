import type { WordSetSummary } from "@streetthai/content";
import { Link, useHydrated } from "@tanstack/react-router";
import type { ListAccess } from "../../billing/last-access.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { DeviceMarks, hiddenForAccess } from "../../components/device-marks.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import type { FocusReturn } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import type { SetOrigin } from "../saved/list-search.ts";
import { accessSections } from "../topics/access-sections.ts";
import { ListSection } from "../topics/topics-tab.tsx";
import { SetRow } from "./set-row.tsx";
import { wordsList, wordsTitle } from "./set-words.ts";

export interface WordsScreenProps {
  /** The Word Sets in the order of their Topics. */
  sets: readonly WordSetSummary[];
  /** The last access this device knew, or `undefined` when it knows nothing: then no set has a lock. */
  access: ListAccess | undefined;
  /** Where the Learner came from, unless it is Phrases. Back leads there. */
  from: SetOrigin | undefined;
  focusReturn: FocusReturn;
  /** Hears a tap on the arrow back. */
  onBack?: () => void;
}

/**
 * Every Word Set on a phone, the free ones first. Sets that need the Thailand Pass stand under their own
 * heading with a lock, and open too. With paid access all of them stand in one list.
 */
export function WordsScreen({ sets, access, from, focusReturn, onBack }: WordsScreenProps) {
  return (
    <ScreenFrame
      slot="words"
      className="lg:mx-auto lg:w-full lg:max-w-120"
      headerClassName="px-3"
      header={
        <Link
          to={from === "home" ? "/" : "/phrases"}
          resetScroll={false}
          onClick={(event) => {
            if (isPlainClick(event)) onBack?.();
          }}
          aria-label={from === "home" ? "Back to Home" : "Back to Phrases"}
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
                list={wordsList}
                from={from}
                focusReturn={focusReturn}
              />
            ))}
          </ListSection>
        ))}
      </div>
    </ScreenFrame>
  );
}
