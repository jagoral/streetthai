import type { ListAccess } from "../../billing/last-access.ts";
import { openerIn, useOpener, type FocusReturn } from "../../lib/focus-return.ts";
import { PracticeRow } from "../topics/practice-row.tsx";
import type { PricesSearch } from "./prices-search.ts";
import { pricesDetail, pricesTitle } from "./prices-words.ts";

export interface PricesRowProps {
  /** The Learner's access, or `undefined` while the app does not know it. */
  access: ListAccess | undefined;
  /** The list the row stands in, for the way back to it. */
  list: string;
  /** Where Close leads, unless it is Phrases. */
  search?: PricesSearch;
  focusReturn: FocusReturn;
}

/** The row on a phone that opens Listen to prices. */
export function PricesRow({ access, list, search = {}, focusReturn }: PricesRowProps) {
  const opener = useOpener(focusReturn, openerIn(list, "prices"));
  return (
    <PracticeRow
      link={{ to: "/prices", search }}
      title={pricesTitle}
      detail={pricesDetail(access)}
      picture="prices-by-ear"
      opener={opener}
    />
  );
}
