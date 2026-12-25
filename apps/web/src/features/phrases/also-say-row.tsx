import { Link } from "@tanstack/react-router";
import { Chevron } from "../../components/chevron.tsx";
import { LockIcon } from "../../components/lock-icon.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { alsoSaySlot, fullerLink, useRowFocus, type AlsoSayProps } from "./also-say.tsx";
import { LineRowParts, lineRowClassName } from "./line-row.tsx";

/**
 * The row "You can also say" on a phone, under the title of a simple phrase. A tap opens its Fuller Version
 * in silence, or the offer when it is locked. Each way back puts the focus on the row.
 */
export function AlsoSayRow({ fuller, simple, memory }: Omit<AlsoSayProps, "isLow">) {
  const { meaning, gate } = fuller;
  return (
    <Link
      ref={useRowFocus(simple, memory)}
      {...fullerLink(fuller, simple)}
      data-slot={alsoSaySlot}
      data-practice=""
      className={lineRowClassName}
    >
      <LineRowParts
        label="You can also say"
        sentence={asTitle(meaning)}
        sign={
          gate === "locked" ? (
            <LockIcon className="size-5 forced-colors:text-inherit" />
          ) : (
            gate === "open" && <Chevron direction="forward" className="size-5" />
          )
        }
      />
    </Link>
  );
}
