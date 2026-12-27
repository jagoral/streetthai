import { Link } from "@tanstack/react-router";
import type { MouseEvent, ReactNode } from "react";
import { isPlainClick } from "../../stage/list-stage.tsx";
import type { PricesExit } from "./prices-search.ts";

export interface ExitLinkProps {
  exit: PricesExit;
  /** Hears the click first, and can keep the Learner here. */
  onClick?: (event: MouseEvent) => void;
  /** Takes the place of leaving, for a result that the Learner sees first. */
  onStop?: (() => void) | undefined;
  className: string;
  "aria-label"?: string;
  "aria-keyshortcuts"?: string;
  children: ReactNode;
}

/** A link out of Listen to prices, back to where it was opened. */
export function ExitLink({ exit, onClick, onStop, ...link }: ExitLinkProps) {
  return (
    <Link
      {...exit.link}
      {...link}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || !isPlainClick(event)) return;
        if (onStop !== undefined) {
          event.preventDefault();
          onStop();
          return;
        }
        exit.onLeave(event.detail === 0 ? "key" : "click");
      }}
    />
  );
}
