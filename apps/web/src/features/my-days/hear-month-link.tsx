import { Link, useRouteContext } from "@tanstack/react-router";
import { openerIn, useOpener } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import { PlayGlyph } from "../steps/step-player.tsx";
import { daysLinkClassName } from "./days-classes.ts";
import { fromDays } from "./days-words.ts";
import { wayToMonth } from "./diary-links.ts";

export interface HearMonthLinkProps {
  /** `2026-12` */
  month: string;
  name: string;
}

/** "Hear December": plays the days of a month from the first to the last. */
export function HearMonthLink({ month, name }: HearMonthLinkProps) {
  const { focusReturn } = useRouteContext({ from: "__root__" });
  return (
    <Link
      {...wayToMonth(month)}
      state={fromDays}
      {...useOpener(focusReturn, openerIn("days", month))}
      className={cn(daysLinkClassName, "min-h-11 gap-2 rounded-[22px] py-1 pr-4 pl-3 text-ui-note")}
    >
      <PlayGlyph sounds={false} className="size-4" />
      {`Hear ${name}`}
    </Link>
  );
}
