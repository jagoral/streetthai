import { useEffect, type AriaRole, type ReactNode } from "react";
import { watchPointerFocus } from "../lib/pointer-focus.ts";
import { cn } from "../lib/utils.ts";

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
  /** The desktop rail. */
  rail?: ReactNode;
  /** Whether the open screen fills the window, without the rail. */
  isWhole?: boolean;
  children: ReactNode;
}

/** The frame of the whole app: from 1024px every screen but a whole one stands right of the rail. */
export function AppFrame({ rail, isWhole = false, children }: AppFrameProps) {
  useEffect(() => watchPointerFocus(document), []);
  return (
    <>
      <StatusBarGround />
      {!isWhole && rail}
      <div className={isWhole ? undefined : "lg:pl-24 landing:pl-0"}>{children}</div>
    </>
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
