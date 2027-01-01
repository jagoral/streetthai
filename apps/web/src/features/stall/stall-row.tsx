import { Link, useHydrated, useRouteContext } from "@tanstack/react-router";
import { Chevron } from "../../components/chevron.tsx";
import { cn } from "../../lib/utils.ts";
import { createFocusReturn, useOpener } from "../../lib/focus-return.ts";
import { missingLines, stallDetail, stallDoneDetail, waitsFor } from "./stall-lines.ts";
import { stallTitle } from "./stall-title.ts";

export interface StallRowProps {
  /** Names the row, so that it takes the focus back. */
  name: string;
  /** The ids of the phrases that the Learner met. */
  met: ReadonlySet<string>;
}

/**
 * The row of the Topic "First days" that opens the talk at the drinks stall. Until the Learner has met all their
 * lines of the talk it opens nothing and names the ones that are missing.
 */
export function StallRow({ name, met }: StallRowProps) {
  const { content, focusReturn = noReturn, stallVisits } = useRouteContext({ strict: false });
  const isHydrated = useHydrated();
  const opener = useOpener(focusReturn, name);
  if (content?.hasStallTalk !== true) return null;
  const missing = missingLines(met, content.phrases);
  if (missing.length > 0)
    return (
      <div data-slot="stall-row" className={rowClassName}>
        <RowWords detail={waitsFor(missing)} />
      </div>
    );
  const isDone = isHydrated && stallVisits?.last() !== undefined;
  const detail = isDone ? stallDoneDetail : stallDetail;
  return (
    <Link
      to="/stall"
      {...opener}
      data-slot="stall-row"
      aria-label={`${stallTitle}. ${detail}`}
      className={cn(
        rowClassName,
        "transition-colors duration-120 ease-settle touch-control hover:bg-muted active:bg-muted",
      )}
    >
      <RowWords detail={detail} />
      <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
    </Link>
  );
}

const rowClassName =
  "-mx-4 mt-6 flex min-h-16 items-center gap-3.5 rounded-3xl bg-card px-4 py-2.5 text-card-foreground lg:max-w-120";

const noReturn = createFocusReturn();

interface RowWordsProps {
  readonly detail: string;
}

function RowWords({ detail }: RowWordsProps) {
  return (
    <span className="min-w-0 flex-1 wrap-anywhere">
      <span className="block text-ui-lead font-medium">{stallTitle}</span>
      <span className="block text-ui-sm text-pretty text-muted-foreground">{detail}</span>
    </span>
  );
}
