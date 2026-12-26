import { Link, useRouteContext } from "@tanstack/react-router";
import { Chevron } from "../../components/chevron.tsx";
import { createFocusReturn, useOpener } from "../../lib/focus-return.ts";
import { stallTitle } from "../conversation/conversation-title.ts";
import { knowsOwnLines, stallDetail } from "./stall-lines.ts";

export interface StallRowProps {
  /** Names the row, so that it takes the focus back. */
  name: string;
  /** The ids of the phrases that the Learner met. */
  met: ReadonlySet<string>;
}

/**
 * The row of the Topic "First days" that opens the talk at the drinks stall. It comes once the Learner has
 * met all their lines of the talk, so the page from the server never has it.
 */
export function StallRow({ name, met }: StallRowProps) {
  const { content, focusReturn = noReturn } = useRouteContext({ strict: false });
  const opener = useOpener(focusReturn, name);
  if (content?.hasStallTalk !== true || !knowsOwnLines(met)) return null;
  return (
    <Link
      to="/stall"
      {...opener}
      data-slot="stall-row"
      aria-label={`${stallTitle}. ${stallDetail}`}
      className="-mx-4 mt-6 flex min-h-16 items-center gap-3.5 rounded-3xl bg-card px-4 py-2.5 text-card-foreground transition-colors duration-120 ease-settle touch-control hover:bg-muted active:bg-muted lg:max-w-120"
    >
      <span className="min-w-0 flex-1 wrap-anywhere">
        <span className="block text-ui-lead font-medium">{stallTitle}</span>
        <span className="block text-ui-sm text-balance text-muted-foreground">{stallDetail}</span>
      </span>
      <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
    </Link>
  );
}

const noReturn = createFocusReturn();
