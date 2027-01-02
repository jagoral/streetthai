import { Link, useRouteContext } from "@tanstack/react-router";
import { useId, type ReactNode } from "react";
import { NavGlyph, settingsItem } from "../../components/nav-items.tsx";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { useHere, useWayBack, type WayBack as Way } from "../../lib/came-from.tsx";
import { wayBackMark } from "../../lib/early-back.tsx";
import { useOpener } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import { usePlaceOnPage } from "./use-place-on-page.ts";

export interface PlacePageProps {
  children: ReactNode;
}

/** A page of the three places on a phone, under which the bar stands. It opens again where the Learner left it. */
export function PlacePage({ children }: PlacePageProps) {
  usePlaceOnPage();
  return (
    <main className="min-h-dvh bg-background pt-[env(safe-area-inset-top,0px)] pr-[max(24px,env(safe-area-inset-right,0px))] pb-(--tab-clear) pl-[max(24px,env(safe-area-inset-left,0px))] text-foreground wrap-anywhere">
      {children}
    </main>
  );
}

export interface PlaceHeaderProps {
  /** What the place is called, which is also what the way back from Settings says. */
  title: string;
}

/** The head of one of the three places, with the way to Settings. A laptop has that in the rail. */
export function PlaceHeader({ title }: PlaceHeaderProps) {
  return (
    <header className="flex min-h-15 items-center justify-between gap-3 pt-1">
      <h1 tabIndex={-1} className="text-ui-xl outline-none">
        {title}
      </h1>
      <WayToSettings from={title} className="-mr-2.5" />
    </header>
  );
}

export interface WayToSettingsProps {
  /** What the way back from Settings says. */
  from: string;
  className?: string;
}

/** The gear of one of the three places on a phone. */
export function WayToSettings({ from, className }: WayToSettingsProps) {
  const { focusReturn } = useRouteContext({ from: "__root__" });
  return (
    <Link
      to={settingsItem.to}
      state={useHere(from)}
      {...useOpener(focusReturn, "gear")}
      aria-label={settingsItem.label}
      className={cn(iconButtonClassName, "lg:hidden", className)}
    >
      <NavGlyph className="size-6">{settingsItem.outline}</NavGlyph>
    </Link>
  );
}

export interface WayBackProps {
  /** Where the way back leads when no page of the three places led here. */
  to: Way;
  /** A quiet note at the other end, such as "AI voice". */
  note?: string | undefined;
  /** Hears a tap on the way back. */
  onBack?: () => void;
  /** What else stands at the other end, such as Save. */
  children?: ReactNode;
}

export function WayBack({ to, note, onBack, children }: WayBackProps) {
  const { name, link } = useWayBack(to);
  return (
    <header className="flex min-h-15 flex-wrap items-center justify-between gap-x-3 pt-1">
      <Link
        {...link}
        onClick={(event) => {
          if (isPlainClick(event)) onBack?.();
        }}
        {...wayBackMark}
        aria-label={`Back to ${name}`}
        className="-ml-3 flex min-h-11 items-center gap-0.5 rounded-full pr-4 text-ui-lead font-medium touch-control transition-[scale,background-color] duration-120 ease-settle active:scale-98 active:bg-muted motion-reduce:active:scale-100"
      >
        <span className="flex size-11 shrink-0 items-center justify-center">
          <Chevron direction="back" className="size-6" />
        </span>
        {name}
      </Link>
      {note !== undefined && <span className="text-ui-sm text-muted-foreground">{note}</span>}
      {children}
    </header>
  );
}

export interface PlacePartProps {
  title: string;
  /** What stands before its title, such as a lock. */
  sign?: ReactNode;
  /** What stands at the other end of its title, such as a link. */
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function PlacePart({ title, sign, aside, className = "pt-5.5", children }: PlacePartProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className={className}>
      <div className="flex flex-wrap items-center gap-x-2 pb-0.5">
        {sign}
        <h2
          id={headingId}
          className="min-w-0 flex-1 text-[1.25rem]/[1.3] font-medium tracking-[-0.012em] text-balance"
        >
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** A link in a sentence or under a list, with a line that can be seen and room for a thumb. */
export const placeLinkClassName =
  "inline-flex min-h-11 items-center text-ui-md underline decoration-input underline-offset-5 touch-control transition-opacity duration-120 ease-settle active:opacity-60";

/** The title of a page under one of the three places. */
export const placeTitleClassName =
  "pt-0.5 text-[1.875rem]/[1.2] font-medium tracking-[-0.022em] text-balance outline-none lg:text-ui-title";
