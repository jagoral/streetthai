import type { AriaRole, ReactNode } from "react";

export interface AppShellProps {
  title: string;
  children: ReactNode;
}

export interface BodyTextProps {
  role?: AriaRole;
  children: ReactNode;
}

export function AppShell({ title, children }: AppShellProps) {
  return (
    <main className="min-h-dvh bg-background p-safe-8 text-foreground">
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
