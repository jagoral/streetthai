import type { GoodToKnow, PhraseCard } from "@streetthai/content";
import type { RefObject } from "react";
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
}

/** The row under the replies on a phone. A tap opens the note in a sheet, and nothing opens by itself. */
export function GoodToKnowRow({ note: { title, text } }: GoodToKnowRowProps) {
  return (
    <BottomSheet>
      <BottomSheetTrigger
        aria-label={`${label}: ${title}`}
        data-slot="good-to-know"
        className={lineRowInGridClassName}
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

export interface GoodToKnowLineProps extends GoodToKnowRowProps {
  /** What the note opens over, so that the sentence stays in sight. */
  anchor: RefObject<HTMLElement | null>;
  /** Whether it is lower, so that it keeps clear of the title in a low window. */
  isLow: boolean;
}

/** The same on a desktop, in the place and the look of "You can also say". A phrase never has both. */
export function GoodToKnowLine({ note: { title, text }, anchor, isLow }: GoodToKnowLineProps) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={`${label}: ${title}`}
        data-slot={alsoSaySlot}
        className={cn(alsoSayClassName(isLow), "text-left")}
      >
        <AlsoSayParts label={label} sentence={title} gate="open" />
      </PopoverTrigger>
      <PopoverContent
        anchor={anchor}
        className="flex max-h-(--available-height) w-142 max-w-(--available-width) flex-col gap-1.5 overflow-y-auto"
      >
        <PopoverTitle className="text-ui-sm text-muted-foreground">{label}</PopoverTitle>
        <p className="text-ui-lead text-pretty">{inWholeNames(text)}</p>
      </PopoverContent>
    </Popover>
  );
}

const label = "Good to know";

/** Keeps a name such as 7-Eleven on one line, with a word joiner after its hyphen. */
function inWholeNames(text: string): string {
  return text.replace(/(?<=\d-)(?=\p{L})/gu, "\u2060");
}
