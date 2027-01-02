import { Outlet, useChildMatches } from "@tanstack/react-router";
import { useEffect, useRef, type AriaRole, type ReactNode } from "react";
import { watchPointerFocus } from "../lib/pointer-focus.ts";
import { useTabChange } from "../lib/use-tab-change.ts";
import { cn } from "../lib/utils.ts";
import { navItems, useCurrentNavIndex } from "./nav-items.tsx";
import { SideRail } from "./side-rail.tsx";
import { TabBar, useTabIndex } from "./tab-bar.tsx";

export interface AppShellProps {
  title: string;
  /** What stands over the title, such as a way back. */
  back?: ReactNode;
  /** `close` is a 24px gutter under a large title, for a screen of tone strokes. */
  gutter?: "wide" | "close";
  /** A quiet note right of the title. */
  note?: string | undefined;
  children?: ReactNode;
}

export interface BodyTextProps {
  role?: AriaRole;
  children: ReactNode;
}

export interface AppFrameProps {
  /** The foot of the desktop rail. */
  foot?: ReactNode;
  /** What stands in the place of the rail of today. */
  rail?: ReactNode;
  /** Whether the open screen fills the window, without the rail. */
  isWhole?: boolean;
  children: ReactNode;
}

/** The frame of the whole app: from 1024px every screen but a whole one stands right of the rail. */
export function AppFrame({ foot, rail, isWhole = false, children }: AppFrameProps) {
  const current = useCurrentNavIndex();
  useEffect(() => watchPointerFocus(document), []);
  return (
    <>
      <StatusBarGround />
      {!isWhole && (rail ?? <SideRail items={navItems} current={current} foot={foot} />)}
      <div className={isWhole ? undefined : "lg:pl-24 landing:pl-0"}>{children}</div>
    </>
  );
}

/**
 * The learner shell around the four root tabs: the current tab screen renders through its
 * `<Outlet />`, above the floating tab bar on phones and tablets. The screen fades out behind the bar.
 */
export function LearnerShell() {
  const screen = useRef<HTMLDivElement>(null);
  const path = useChildMatches({ select: ([match]) => match?.fullPath });
  useTabChange(
    screen,
    navItems.findIndex(({ to }) => to === path),
  );
  return (
    <div
      data-learner-shell=""
      className="group/shell lg:[--tab-clear:--spacing(8)] landing:[--tab-clear:0px]"
    >
      <div className="overflow-x-clip">
        <div ref={screen} data-slot="tab-screen">
          <Outlet />
        </div>
      </div>
      <div
        aria-hidden="true"
        data-slot="tab-fade"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-[calc(var(--tab-clear)+16px)] bg-linear-to-b from-transparent to-background to-88% sideways:h-(--tab-clear) lg:hidden landing:hidden"
      />
      <TabBar items={navItems} current={useTabIndex()} />
    </div>
  );
}

export function AppShell({ title, back, gutter = "wide", note, children }: AppShellProps) {
  const close = gutter === "close";
  return (
    <main
      className={cn(
        "min-h-dvh bg-background text-foreground group-data-learner-shell/shell:pb-(--tab-clear) group-data-learner-shell/shell:lg:mx-auto group-data-learner-shell/shell:lg:max-w-160",
        close
          ? "pt-[env(safe-area-inset-top,0px)] pr-[max(24px,env(safe-area-inset-right,0px))] pb-[max(24px,env(safe-area-inset-bottom,0px))] pl-[max(24px,env(safe-area-inset-left,0px))]"
          : "p-safe-8",
      )}
    >
      {back}
      <div
        className={cn("flex flex-wrap items-center justify-between gap-x-3", close && "min-h-13")}
      >
        <h1
          tabIndex={-1}
          className={cn("text-foreground outline-none", close ? "text-ui-xl" : "my-4 text-ui-lg")}
        >
          {title}
        </h1>
        {note !== undefined && <p className="text-ui-sm text-muted-foreground">{note}</p>}
      </div>
      {children}
    </main>
  );
}

export function BodyText({ role, children }: BodyTextProps) {
  return (
    <p role={role} className="my-2 text-muted-foreground">
      {children}
    </p>
  );
}

/**
 * The solid ground of the status bar in the installed app, which screens scroll under. Without a fixed,
 * opaque element at the top edge, iOS 26 and later blur and shade the top of every screen.
 */
function StatusBarGround() {
  return <div aria-hidden="true" data-slot="status-bar-ground" className="status-ground" />;
}
