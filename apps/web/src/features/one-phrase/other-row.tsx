import { Link, useRouteContext, type LinkProps } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { LockIcon } from "../../components/lock-icon.tsx";
import { useHere } from "../../lib/came-from.tsx";
import { openerIn, useOpener } from "../../lib/focus-return.ts";

export interface OtherRowProps {
  /** Names the row, so that it takes the focus back. */
  name: string;
  /** What the open page is called, for the way back. */
  from: string;
  way: LinkProps;
  /** Why somebody would open it, such as "You can also say". */
  label?: string;
  children: string;
  isLocked?: boolean;
  /** What stands before the arrow. */
  sign?: ReactNode;
}

/** A quiet row that leads from a line to what belongs to it. */
export function OtherRow({
  name,
  from,
  way,
  label,
  children,
  isLocked = false,
  sign,
}: OtherRowProps) {
  const { focusReturn } = useRouteContext({ from: "__root__" });
  const opener = useOpener(focusReturn, openerIn("others", name));
  return (
    <Link
      {...way}
      state={useHere(from)}
      {...opener}
      data-slot="other-row"
      data-practice=""
      draggable={false}
      className="-mx-2 flex min-h-13 items-center gap-3 rounded-2xl px-2 py-1.5 touch-control transition-colors duration-120 ease-settle hover:bg-muted active:bg-tab-pill active:duration-0"
    >
      <span className="flex min-w-0 flex-1 flex-col">
        {label !== undefined && (
          <>
            <span className="text-ui-sm text-muted-foreground">{label}</span>{" "}
          </>
        )}
        <span className="text-ui-lead text-pretty">{children}</span>
      </span>
      {isLocked && <span className="sr-only">Needs the Thailand Pass.</span>}
      {sign}
      {isLocked ? (
        <LockIcon className="size-4.5 shrink-0 text-muted-foreground" />
      ) : (
        <Chevron direction="forward" className="size-5.5 shrink-0 text-muted-foreground" />
      )}
    </Link>
  );
}
