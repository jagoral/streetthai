import { Link, useRouteContext, useRouter } from "@tanstack/react-router";
import { useId, useLayoutEffect, type ReactNode } from "react";
import { NavGlyph, settingsItem } from "../../components/nav-items.tsx";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { useHere, useOwnHref, useWayBack, type WayBack as Way } from "../../lib/came-from.tsx";
import { useOpener } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";

export interface PlacePageProps {
  children: ReactNode;
}

/** A page of the three places on a phone, under which the bar stands. It opens again where the Learner left it. */
export function PlacePage({ children }: PlacePageProps) {
  const { listScroll } = useRouteContext({ from: "__root__" });
  const router = useRouter();
  const href = useOwnHref();
  useLayoutEffect(() => {
    if (router.state.location.state.isWayBack === true) listScroll.returnTo(href);
    return listScroll.follow(href);
  }, [href, listScroll, router]);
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

/** The head of one of the three places, with the gear. */
export function PlaceHeader({ title }: PlaceHeaderProps) {
  return (
    <header className="flex min-h-15 items-center justify-between gap-3 pt-1">
      <h1 tabIndex={-1} className="text-ui-xl outline-none">
        {title}
      </h1>
      <Gear from={title} className="-mr-2.5" />
    </header>
  );
}

export interface GearProps {
  /** What the page is called, for the way back. */
  from: string;
  /** Whether it stands on a picture. */
  isOnPicture?: boolean;
  className?: string;
}

/** The way to Settings, in the corner of each of the three places and nowhere else. A laptop has it in the rail. */
export function Gear({ from, isOnPicture = false, className }: GearProps) {
  const { focusReturn } = useRouteContext({ from: "__root__" });
  return (
    <Link
      to={settingsItem.to}
      state={useHere(from)}
      {...useOpener(focusReturn, "gear")}
      aria-label={settingsItem.label}
      className={cn(
        iconButtonClassName,
        isOnPicture && "bg-card text-card-foreground shadow-[0_1px_8px_#112d4e1f]",
        "lg:hidden",
        className,
      )}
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
}

/** The way back to where the Learner came from, and what it is called. */
export function WayBack({ to, note }: WayBackProps) {
  const { name, link } = useWayBack(to);
  return (
    <header className="flex min-h-15 items-center justify-between gap-3 pt-1">
      <Link
        {...link}
        aria-label={`Back to ${name}`}
        className="-ml-3 flex min-h-11 items-center gap-0.5 rounded-full pr-4 text-ui-lead font-medium touch-control transition-[scale,background-color] duration-120 ease-settle active:scale-98 active:bg-muted motion-reduce:active:scale-100"
      >
        <span className="flex size-11 shrink-0 items-center justify-center">
          <Chevron direction="back" className="size-6" />
        </span>
        {name}
      </Link>
      {note !== undefined && <span className="text-ui-sm text-muted-foreground">{note}</span>}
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

/** A part of a page, under its title. */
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
