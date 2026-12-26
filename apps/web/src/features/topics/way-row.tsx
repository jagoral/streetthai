import { Link, type LinkProps } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { cn } from "../../lib/utils.ts";
import { RowNumber, listStageRowClassName } from "../../stage/list-stage.tsx";
import type { LeftList } from "../../stage/stage-memory.ts";

export interface WayRowProps {
  /** What it opens. On the way back from there the row takes the focus (`leftList`). */
  name: LeftList["name"];
  link: LinkProps;
  /** What a screen reader says. */
  label: string;
  /** The sign or the picture before the title. */
  lead: ReactNode;
  title: string;
  /** A quiet second line. */
  detail?: string;
  count?: number;
  /** Whether an arrow says that there is something to do. Without one the row only says what comes later. */
  hasArrow?: boolean;
  /** Keeps the row still, as while a payment runs. */
  waiting: boolean;
}

/** A row over the Topics on a desktop that opens another list or an exercise. */
export function WayRow({
  name,
  link,
  label,
  lead,
  title,
  detail,
  count,
  hasArrow = true,
  waiting,
}: WayRowProps) {
  return (
    <li className="flex flex-col">
      <Link
        {...link}
        data-way={name}
        resetScroll={false}
        activeProps={{}}
        aria-label={label}
        aria-disabled={waiting}
        onClick={(event) => {
          if (waiting) event.preventDefault();
        }}
        className={cn(
          listStageRowClassName,
          "gap-2 text-ui-note leading-5.5 grand:text-ui-lead",
          detail !== undefined && "min-h-15 py-1.75",
        )}
      >
        {lead}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-medium">{title}</span>
          {detail !== undefined && (
            <span className="text-ui-sm text-muted-foreground grand:text-ui-md">{detail}</span>
          )}
        </span>
        {count !== undefined && <RowNumber>{count}</RowNumber>}
        {hasArrow && (
          <Chevron
            direction="forward"
            className="-mr-0.5 size-4.5 shrink-0 text-muted-foreground"
          />
        )}
      </Link>
    </li>
  );
}
