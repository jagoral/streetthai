import type { ReactNode } from "react";
import { cn } from "../../lib/utils.ts";

/** The classes of a row that stands alone, on the button or link around `LineRowParts`. */
export const lineRowClassName =
  "-mx-3 flex min-h-11 items-start gap-3 rounded-[22px] px-3 py-2.5 text-left touch-control transition-colors duration-120 ease-settle active:bg-muted @max-[260px]:grid @max-[260px]:grid-cols-[minmax(0,1fr)_max-content] @max-[260px]:gap-y-0.5";

/**
 * The same row in a grid of rows, `lineRowsClassName`, whose sentences all start at one place. The keyboard
 * scrolls it clear of the player.
 */
export const lineRowInGridClassName =
  "col-span-full grid min-h-11 scroll-mb-56 grid-cols-subgrid items-start rounded-[22px] px-3 py-2.5 text-left touch-control transition-colors duration-120 ease-settle active:bg-muted @max-[260px]:gap-y-0.5";

export const lineRowsClassName =
  "-mx-3 grid grid-cols-[max-content_minmax(0,1fr)_max-content] gap-x-3 gap-y-1 @max-[260px]:grid-cols-[minmax(0,1fr)_max-content]";

export interface LineRowPartsProps {
  /** Who says it, such as "They may say". */
  label: string;
  /** What stands before the label, such as an arrow back. */
  lead?: ReactNode;
  /** The English of the line, without its last full stop. */
  sentence: ReactNode;
  /** What a tap does: a small Play, an arrow or a lock. Or `SavedMark` in a row that leads back. */
  sign?: ReactNode;
  /** Whether the row is the filled one, whose line is large. */
  isLarge?: boolean;
  /** Whether it is a line of the Learner, so that its label looks like "You say". */
  isYours?: boolean;
}

/**
 * What stands in the row of a line that is not the large one: who says it, what it means, and the sign of
 * what a tap does. With large text the label stands over the sentence. The element around it needs a
 * `@container` and one of the classes above.
 */
export function LineRowParts({
  label,
  lead,
  sentence,
  sign,
  isLarge = false,
  isYours = false,
}: LineRowPartsProps) {
  return (
    <>
      <span
        className={cn(
          "shrink-0 leading-5.5 @max-[260px]:col-span-full",
          isYours ? "text-ui-md font-medium" : "text-ui-sm",
          !isLarge && !isYours && "text-muted-foreground",
        )}
      >
        {lead !== undefined && (
          <span className="mr-1.5 -ml-1 inline-block align-[-0.1875rem]">{lead}</span>
        )}
        {label}
      </span>{" "}
      <span className="min-w-0 flex-1 text-ui-md">{sentence}</span>
      <span className="flex h-5.5 items-center text-muted-foreground">{sign}</span>
    </>
  );
}
