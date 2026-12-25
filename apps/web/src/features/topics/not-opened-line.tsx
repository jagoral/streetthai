import type { PhraseSummary } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { asTitle } from "../../lib/as-title.ts";
import { textPressClassName } from "../../components/action-class.ts";
import { cn } from "../../lib/utils.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";

export interface NotOpenedLineProps {
  /** The phrases that are still new, while one of them stands before an opened one. */
  notOpened: readonly PhraseSummary[];
  /** Hears that the first of them opens. */
  onOpen: (id: string) => void;
}

/** Says which phrases of a Topic are still new, and opens the first. Nothing when there are none. */
export function NotOpenedLine({ notOpened, onOpen }: NotOpenedLineProps) {
  const [first, ...others] = notOpened;
  if (first === undefined) return null;
  return (
    <p data-slot="topic-not-opened" className="text-ui-md">
      <Link
        to="/phrases/$id"
        params={{ id: first.id }}
        data-practice=""
        onClick={(event) => {
          if (isPlainClick(event)) onOpen(first.id);
        }}
        className={cn(
          textPressClassName,
          "touch-control inline-flex min-h-11 items-center py-2 underline underline-offset-4 wrap-anywhere",
        )}
      >
        {notOpenedWords(first, others.length)}
      </Link>
    </p>
  );
}

function notOpenedWords({ meaning }: PhraseSummary, others: number): string {
  const title = asTitle(meaning);
  return `Not opened yet: ${title}${others === 0 ? "" : `${/[?!]$/.test(title) ? "" : ","} and ${others} more`}`;
}
