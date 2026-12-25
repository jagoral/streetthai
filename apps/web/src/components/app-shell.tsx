import { Outlet } from "@tanstack/react-router";
import { useEffect, type AriaRole, type ReactNode } from "react";
import { watchPointerFocus } from "../lib/pointer-focus.ts";
import { cn } from "../lib/utils.ts";
import { SideRail } from "./side-rail.tsx";
import { TabBar } from "./tab-bar.tsx";

export interface AppShellProps {
  title: string;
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
  children: ReactNode;
}

/** The frame of the whole app: from 64rem every screen stands right of the rail. */
export function AppFrame({ foot, children }: AppFrameProps) {
  useEffect(() => watchPointerFocus(document), []);
  return (
    <>
      <SideRail foot={foot} />
      <div className="lg:pl-24 landing:pl-0">{children}</div>
    </>
  );
}

/**
 * The learner shell around the four root tabs: the current tab screen renders through its
 * `<Outlet />`, above the floating tab bar on phones and tablets. The screen fades out behind the bar.
 */
export function LearnerShell() {
  return (
    <div
      data-learner-shell=""
      className="group/shell lg:[--tab-clear:--spacing(8)] landing:[--tab-clear:0px]"
    >
      <Outlet />
      <div
        aria-hidden="true"
        data-slot="tab-fade"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-[calc(var(--tab-clear)+16px)] bg-linear-to-b from-transparent to-background to-88% lg:hidden landing:hidden"
      />
      <TabBar />
    </div>
  );
}

export function AppShell({ title, gutter = "wide", note, children }: AppShellProps) {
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
      <div
        className={cn("flex flex-wrap items-center justify-between gap-x-3", close && "min-h-13")}
      >
        <h1 className={cn("text-foreground", close ? "text-ui-xl" : "my-4 text-ui-lg")}>{title}</h1>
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
