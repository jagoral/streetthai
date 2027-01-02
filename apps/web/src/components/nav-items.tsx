import type { ReactNode } from "react";
import { cn } from "../lib/utils.ts";

export interface NavItem {
  readonly label: string;
  readonly to: string;
  readonly outline: ReactNode;
  readonly filled: (playing: boolean) => ReactNode;
  /** What its icon does on a tap in the tab bar. */
  readonly act: string;
}

export interface NavGlyphProps {
  className?: string;
  strokeWidth?: number;
  children: ReactNode;
}

/** Whether a page belongs to Settings. The Thailand Pass does, unless something with a lock led there. */
export function isOfSettings({ pathname, search }: OpenAddress): boolean {
  if (pathname === "/plans") return !["phrase", "topic", "set"].some((lead) => lead in search);
  return (
    pathname === "/settings" || pathname.startsWith("/settings/") || settingsPages.has(pathname)
  );
}

interface OpenAddress {
  readonly pathname: string;
  readonly search: object;
}

export function NavGlyph({ className, strokeWidth = 1.8, children }: NavGlyphProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={strokeWidth}
    >
      {children}
    </svg>
  );
}

const settingsPages = new Set(["/privacy", "/terms", "/refund"]);

const solid = { fill: "currentColor", strokeWidth: 1.5 } as const;

const settingsGear =
  "M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z";

export const settingsItem = {
  label: "Settings",
  to: "/settings",
  act: "animate-act-turn",
  outline: (
    <>
      <path d={settingsGear} />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  filled: (playing: boolean): ReactNode => (
    <path
      {...solid}
      strokeWidth={1.2}
      fillRule="evenodd"
      clipRule="evenodd"
      d={`${settingsGear}M15.8 12a3.8 3.8 0 1 0-7.6 0a3.8 3.8 0 1 0 7.6 0z`}
      className={cn("origin-[12px_12px]", playing && "motion-safe:animate-tab-gear")}
    />
  ),
} as const satisfies NavItem;
