import type { GoodToKnow, PhraseCard } from "@streetthai/content";
import { useState, type RefObject } from "react";
import { iconButtonClassName } from "../../components/action-class.ts";
import { CloseIcon } from "../../components/close-icon.tsx";
import { Chevron } from "../../components/chevron.tsx";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetDescription,
  BottomSheetHeader,
  BottomSheetTrigger,
} from "../../components/ui/bottom-sheet.tsx";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "../../components/ui/popover.tsx";
import { cn } from "../../lib/utils.ts";
import { AlsoSayParts, alsoSayClassName, alsoSaySlot } from "./also-say.tsx";
import { LineRowParts, lineRowInGridClassName } from "./line-row.tsx";

/** A Phrase Card with the note beside it, if it has one. */
export interface NotedPhrase extends PhraseCard {
  readonly goodToKnow?: GoodToKnow;
}

export interface GoodToKnowRowProps {
  note: GoodToKnow;
  className?: string | undefined;
}

/** The row under the replies on a phone. A tap opens the note in a sheet, and nothing opens by itself. */
export function GoodToKnowRow({ note: { title, text }, className }: GoodToKnowRowProps) {
  return (
    <BottomSheet>
      <BottomSheetTrigger
        aria-label={`${label}: ${title}`}
        data-slot="good-to-know"
        className={cn(lineRowInGridClassName, "mt-2", className)}
      >
        <LineRowParts
          label={label}
          sentence={title}
          sign={<Chevron direction="forward" className="size-5" />}
        />
      </BottomSheetTrigger>
      <BottomSheetContent>
        <BottomSheetHeader title={title} />
        <BottomSheetDescription className="px-4 text-ui-lead text-pretty text-foreground @min-[320px]:px-6">
          {inWholeNames(text)}
        </BottomSheetDescription>
      </BottomSheetContent>
    </BottomSheet>
  );
}

export interface GoodToKnowLineProps extends Pick<GoodToKnowRowProps, "note"> {
  /** The replies, which the open note covers, so that the sentence stays in sight. */
  over: RefObject<HTMLElement | null>;
  /** What it opens above when the replies are not in sight as a whole, as with very large text. */
  above: RefObject<HTMLElement | null>;
  /** Whether it is lower, so that it keeps clear of the title in a low window. */
  isLow: boolean;
}

/** The same on a desktop, in the place and the look of "You can also say". A phrase never has both. */
export function GoodToKnowLine({ note: { title, text }, over, above, isLow }: GoodToKnowLineProps) {
  const [isOver, setIsOver] = useState(true);
  return (
    <Popover
      onOpenChange={(isOpen) => {
        if (isOpen) setIsOver(isInSight(over.current, above.current));
      }}
    >
      <PopoverTrigger
        aria-label={`${label}: ${title}`}
        data-slot={alsoSaySlot}
        className={cn(alsoSayClassName(isLow), "text-left", isLow && "mt-1")}
      >
        <AlsoSayParts label={label} sentence={title} gate="open" opens="box" />
      </PopoverTrigger>
      <PopoverContent
        anchor={isOver ? over : above}
        {...(isOver ? { sideOffset: ({ anchor }) => -anchor.height } : {})}
        className={cn(
          "flex max-h-(--available-height) flex-col overflow-y-auto pt-2 pr-3",
          isOver ? "min-h-(--anchor-height) w-(--anchor-width)" : "w-142 max-w-(--available-width)",
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <PopoverTitle className="text-ui-lead-lg font-medium">{title}</PopoverTitle>
          <PopoverClose aria-label="Close" className={cn(iconButtonClassName, "hover:bg-muted")}>
            <CloseIcon className="size-5" />
          </PopoverClose>
        </div>
        <p className="max-w-160 pr-3 text-ui-lead-lg leading-7 text-pretty">{inWholeNames(text)}</p>
      </PopoverContent>
    </Popover>
  );
}

const label = "Good to know";

/** Whether the replies are there and end above the player. */
function isInSight(replies: HTMLElement | null, player: HTMLElement | null): boolean {
  if (replies === null || player === null || replies.childElementCount === 0) return false;
  return replies.getBoundingClientRect().bottom <= player.getBoundingClientRect().top;
}

/** Keeps a word with a hyphen, such as 7-Eleven or grung-têep, and a number and its word such as 74 million, on one line. */
function inWholeNames(text: string): string {
  return text
    .replace(/(?<=[\d\p{L}]-)(?=\p{L})/gu, "\u2060")
    .replace(/(?<=\d) (?=\p{Ll})/gu, "\u00A0");
}
