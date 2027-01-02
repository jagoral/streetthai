import { Link, useRouteContext } from "@tanstack/react-router";
import type { MouseEvent } from "react";
import { openerIn, useOpener } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import { PlayGlyph } from "../steps/step-player.tsx";
import { daysLinkClassName } from "./days-classes.ts";
import { fromDays } from "./days-words.ts";
import { wayToMonth } from "./diary-links.ts";
import { useMonthToHear } from "./month-to-hear.ts";

export interface HearMonthLinkProps {
  /** `2026-12` */
  month: string;
  name: string;
}

/**
 * What a link to "Hear December" needs. Its tap starts the first recording without a sound, because a phone lets sound
 * begin only in a tap.
 */
export function useWayToHear(month: string) {
  const { audio, focusReturn } = useRouteContext({ from: "__root__" });
  const url = useMonthToHear(month)?.days[0]?.line.spoken.clip?.url;
  const { ref, onClick } = useOpener(focusReturn, openerIn("days", month));
  return {
    ...wayToMonth(month),
    state: fromDays,
    ref,
    onClick(event: MouseEvent<HTMLAnchorElement>) {
      onClick(event);
      if (url !== undefined) audio.prepare(url);
    },
  };
}

/** "Hear December": plays the days of a month from the first to the last. */
export function HearMonthLink({ month, name }: HearMonthLinkProps) {
  return (
    <Link
      {...useWayToHear(month)}
      className={cn(daysLinkClassName, "min-h-11 gap-2 rounded-[22px] py-1 pr-4 pl-3 text-ui-note")}
    >
      <PlayGlyph sounds={false} className="size-4" />
      {`Hear ${name}`}
    </Link>
  );
}
