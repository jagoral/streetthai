import { Link } from "@tanstack/react-router";
import type { ListAccess } from "../../billing/last-access.ts";
import { Chevron } from "../../components/chevron.tsx";
import { openerIn, useOpener, type FocusReturn } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import { PracticeRow } from "../topics/practice-row.tsx";
import type { PricesSearch } from "./prices-search.ts";
import { pricesDetail, pricesLabel, pricesPicture, pricesTitle } from "./prices-words.ts";

export interface PricesRowProps {
  /** The Learner's access, or `undefined` while the app does not know it. */
  access: ListAccess | undefined;
  /** The list the row stands in, for the way back to it. */
  list: string;
  /** Where Close leads, unless it is Phrases. */
  search?: PricesSearch;
  focusReturn: FocusReturn;
  /** Whether it stands on a desktop stage. */
  onStage?: boolean;
}

/** The row that opens Listen to prices. */
export function PricesRow({
  access,
  list,
  search = {},
  focusReturn,
  onStage = false,
}: PricesRowProps) {
  const opener = useOpener(focusReturn, openerIn(list, "prices"));
  return (
    <PracticeRow
      link={{ to: "/prices", search }}
      title={pricesTitle}
      detail={pricesDetail(access)}
      picture={pricesPicture}
      opener={opener}
      onStage={onStage}
    />
  );
}

export interface PricesLineProps extends Omit<PricesRowProps, "onStage"> {
  className?: string;
}

/** The same way in as a box of one line, for a desktop stage beside a list that has the row. */
export function PricesLine({ access, list, search = {}, focusReturn, className }: PricesLineProps) {
  const opener = useOpener(focusReturn, openerIn(list, "prices"));
  return (
    <Link
      to="/prices"
      search={search}
      {...opener}
      aria-label={pricesLabel(access)}
      className={cn(
        "flex min-h-11 w-fit shrink-0 flex-wrap items-center gap-x-2.5 rounded-[1.25rem] bg-card px-4 py-2 wrap-anywhere transition-colors duration-120 hover:bg-muted active:bg-tab-pill",
        className,
      )}
    >
      <span className="text-ui-note font-medium grand:text-ui-lead">{pricesTitle}</span>
      <span className="flex items-center gap-2.5 text-ui-sm text-muted-foreground">
        {pricesDetail(access)}
        <Chevron direction="forward" className="size-4.5 shrink-0" />
      </span>
    </Link>
  );
}
