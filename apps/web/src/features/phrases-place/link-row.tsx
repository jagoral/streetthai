import { Link, useRouteContext, type LinkProps } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { LockIcon } from "../../components/lock-icon.tsx";
import { useHere } from "../../lib/came-from.tsx";
import { openerIn, useOpener } from "../../lib/focus-return.ts";

export interface LinkRowProps {
  /** Names the row, so that it takes the focus back. */
  name: string;
  /** What the page is called, for the way back. */
  from: string;
  way: LinkProps;
  picture?: ReactNode;
  title: string;
  /** A quiet second line. */
  detail?: string | undefined;
  /** What stands before the arrow or the lock, such as "5 yours". */
  end?: string | undefined;
  isLocked?: boolean;
  /** Hears a tap that opens the row. */
  onOpen?: (() => void) | undefined;
}

/** A row that opens a page: a picture, its name and a few words on what is in it. */
export function LinkRow({
  name,
  from,
  way,
  picture,
  title,
  detail,
  end,
  isLocked = false,
  onOpen,
}: LinkRowProps) {
  const { focusReturn } = useRouteContext({ from: "__root__" });
  const opener = useOpener(focusReturn, openerIn("rows", name));
  const words = [title, detail, end, isLocked ? "locked" : undefined];
  return (
    <li data-slot="link-row">
      <Link
        {...way}
        state={useHere(from)}
        ref={opener.ref}
        onClick={(event) => {
          opener.onClick(event);
          onOpen?.();
        }}
        aria-label={words.filter((part) => part !== undefined).join(", ")}
        className="-mx-2 flex min-h-15 items-center gap-3.5 rounded-2xl px-2 py-1.5 touch-control transition-colors duration-120 ease-settle wrap-anywhere hover:bg-muted active:bg-tab-pill active:duration-0"
      >
        {picture}
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3">
          <span className="flex min-w-0 flex-[1_1_7em] flex-col">
            <span className="text-ui-lead-lg font-medium">{title}</span>
            {detail !== undefined && (
              <span className="text-ui-sm text-pretty text-muted-foreground">{detail}</span>
            )}
          </span>
          {end !== undefined && (
            <span className="text-ui-sm whitespace-nowrap text-muted-foreground">{end}</span>
          )}
        </span>
        <span className="flex w-5.5 shrink-0 items-center justify-center text-muted-foreground">
          {isLocked ? (
            <LockIcon className="size-4.5" />
          ) : (
            <Chevron direction="forward" className="size-5.5" />
          )}
        </span>
      </Link>
    </li>
  );
}
