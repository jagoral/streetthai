import { Outlet } from "@tanstack/react-router";
import type { AriaRole, ReactNode } from "react";
import { RailCollapseScript } from "./rail-collapse.tsx";
import { SideRail } from "./side-rail.tsx";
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
 * The learner shell around the four root tabs: the current tab screen renders through its
 * `<Outlet />`, above the floating tab bar on phones and tablets and right of the rail from 64rem.
 */
export function LearnerShell() {
  return (
    <>
      <RailCollapseScript />
      <div data-learner-shell="" className="group/shell lg:pl-60 lg:[--tab-clear:--spacing(8)]">
        <SideRail />
        <div className="transition-[translate] duration-260 ease-settle lg:rail-collapsed:-translate-x-21">
          <Outlet />
        </div>
        <TabBar />
      </div>
    </>
  );
}

export function AppShell({ title, children }: AppShellProps) {
  return (
    <main className="min-h-dvh bg-background p-safe-8 text-foreground group-data-learner-shell/shell:pb-(--tab-clear) group-data-learner-shell/shell:lg:mx-auto group-data-learner-shell/shell:lg:max-w-160">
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
