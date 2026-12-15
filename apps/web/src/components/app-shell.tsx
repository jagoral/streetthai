import { Outlet } from "@tanstack/react-router";
import type { AriaRole, ReactNode } from "react";
import { TabBar } from "./tab-bar.tsx";

export interface AppShellProps {
  title: string;
  children?: ReactNode;
}

export interface BodyTextProps {
  role?: AriaRole;
  children: ReactNode;
}

/**
 * The learner shell around the four root tabs: renders the current tab screen through its
 * `<Outlet />` above the floating tab bar, and pads each screen clear of the bar.
 */
export function LearnerShell() {
  return (
    <div data-learner-shell="" className="group/shell">
      <Outlet />
      <TabBar />
    </div>
  );
}

export function AppShell({ title, children }: AppShellProps) {
  return (
    <main className="min-h-dvh bg-background p-safe-8 text-foreground group-data-learner-shell/shell:pb-(--tab-clear)">
      <h1 className="my-4 text-ui-lg text-foreground">{title}</h1>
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
