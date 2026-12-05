import { tokenVar } from "@streetthai/ui";
import type { AriaRole, CSSProperties, ReactNode } from "react";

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
    <main style={shellStyle}>
      <h1 style={titleStyle}>{title}</h1>
      {children}
    </main>
  );
}

export function BodyText({ role, children }: BodyTextProps) {
  return (
    <p role={role} style={bodyStyle}>
      {children}
    </p>
  );
}

const shellStyle: CSSProperties = {
  backgroundColor: tokenVar("color", "background"),
  color: tokenVar("color", "foreground"),
  fontFamily: tokenVar("font", "interface"),
  fontSize: "var(--st-text-ui-md-size)",
  lineHeight: "var(--st-text-ui-md-line-height)",
  paddingBlockStart: `calc(${tokenVar("space", "8")} + env(safe-area-inset-top, 0px))`,
  paddingBlockEnd: `calc(${tokenVar("space", "8")} + env(safe-area-inset-bottom, 0px))`,
  paddingInlineStart: `calc(${tokenVar("space", "8")} + env(safe-area-inset-left, 0px))`,
  paddingInlineEnd: `calc(${tokenVar("space", "8")} + env(safe-area-inset-right, 0px))`,
};

const titleStyle: CSSProperties = {
  color: tokenVar("color", "foreground"),
  fontSize: "var(--st-text-ui-lg-size)",
  lineHeight: "var(--st-text-ui-lg-line-height)",
  marginBlock: tokenVar("space", "4"),
};

const bodyStyle: CSSProperties = {
  color: tokenVar("color", "mutedForeground"),
  marginBlock: tokenVar("space", "2"),
};
