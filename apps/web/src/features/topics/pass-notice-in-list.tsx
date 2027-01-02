import { Link, type HistoryState } from "@tanstack/react-router";
import { WarningIcon } from "../../components/warning-icon.tsx";
import { cn } from "../../lib/utils.ts";
import type { PassNotice } from "./pass-notice.ts";

export interface PassNoticeInListProps {
  notice: PassNotice;
  /** What the page that it opens learns, such as the way back. */
  state?: HistoryState;
}

/** Why things are locked, over the list beside a stage. */
export function PassNoticeInList({ notice, ...link }: PassNoticeInListProps) {
  return (
    <div
      className={cn(
        "flex min-h-11 justify-between gap-x-2",
        notice.isWarning ? "flex-col items-start" : "items-center",
      )}
    >
      <p
        className={cn(
          "flex items-start gap-2.5",
          notice.isWarning
            ? "text-ui-note font-medium"
            : "max-w-46 text-ui-sm snug:text-ui-note grand:max-w-none",
        )}
      >
        {notice.isWarning && <WarningIcon className="size-5 shrink-0" />}
        <span className="min-w-0 flex-1">{notice.text}</span>
      </p>
      <Link
        to={notice.to}
        {...link}
        className="flex min-h-11 shrink-0 items-center text-ui-note font-medium underline underline-offset-4"
      >
        {notice.action}
      </Link>
    </div>
  );
}
