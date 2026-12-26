import type { GoodToKnow, PhraseCard } from "@streetthai/content";
import { useState, type RefObject } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { laterCode, WindowLater } from "../../components/window-later.tsx";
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
export function GoodToKnowRow({ note, className }: GoodToKnowRowProps) {
  const [open, setOpen] = useState(false);
  return (
    <WindowLater
      code={sheet}
      open={open}
      onOpenChange={setOpen}
      trigger={
        <button
          type="button"
          aria-label={`${label}: ${note.title}`}
          data-slot="good-to-know"
          className={cn(lineRowInGridClassName, "mt-2", className)}
        >
          <LineRowParts
            label={label}
            sentence={note.title}
            sign={<Chevron direction="forward" className="size-5" />}
          />
        </button>
      }
    >
      {(Sheet, window) => <Sheet note={note} {...window} />}
    </WindowLater>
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
export function GoodToKnowLine({ note, over, above, isLow }: GoodToKnowLineProps) {
  const [open, setOpen] = useState(false);
  const [isOver, setIsOver] = useState(true);
  return (
    <WindowLater
      code={box}
      open={open}
      onOpenChange={(isOpen) => {
        if (isOpen) setIsOver(isInSight(over.current, above.current));
        setOpen(isOpen);
      }}
      trigger={
        <button
          type="button"
          aria-label={`${label}: ${note.title}`}
          data-slot={alsoSaySlot}
          className={cn(alsoSayClassName(isLow), "text-left", isLow && "mt-1")}
        >
          <AlsoSayParts label={label} sentence={note.title} gate="open" opens="box" />
        </button>
      }
    >
      {(Box, window) => (
        <Box note={note} isOver={isOver} anchor={isOver ? over : above} {...window} />
      )}
    </WindowLater>
  );
}

const sheet = laterCode(async () => (await import("./good-to-know-sheet.tsx")).GoodToKnowSheet);
const box = laterCode(async () => (await import("./good-to-know-box.tsx")).GoodToKnowBox);

const label = "Good to know";

/** Whether the replies are there and end above the player. */
function isInSight(replies: HTMLElement | null, player: HTMLElement | null): boolean {
  if (replies === null || player === null || replies.childElementCount === 0) return false;
  return replies.getBoundingClientRect().bottom <= player.getBoundingClientRect().top;
}
