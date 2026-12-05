import type { AriaRole, ReactNode } from "react";

export type AppShellProps = {
  title: string;
  children: ReactNode;
};

export type BodyTextProps = {
  role?: AriaRole;
  children: ReactNode;
};

export function AppShell({ title, children }: AppShellProps) {
  return (
    <main className="min-h-dvh bg-background pt-[calc(--spacing(8)+env(safe-area-inset-top,0px))] pr-[calc(--spacing(8)+env(safe-area-inset-right,0px))] pb-[calc(--spacing(8)+env(safe-area-inset-bottom,0px))] pl-[calc(--spacing(8)+env(safe-area-inset-left,0px))] text-foreground">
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
