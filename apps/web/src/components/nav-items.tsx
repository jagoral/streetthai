import { useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { cn } from "../lib/utils.ts";

export interface NavItem {
  readonly label: string;
  readonly to: string;
  readonly outline: ReactNode;
  readonly filled: (playing: boolean) => ReactNode;
}

export interface NavGlyphProps {
  className?: string;
  strokeWidth?: number;
  children: ReactNode;
}

/**
 * Index in `navItems` of the root tab that owns the current route: Listen to prices, Listen to answers,
 * Saved and a Topic belong to Phrases, the Paywall to Phrases when a Topic or a phrase led there, and it and the legal
 * pages to Settings otherwise.
 */
export function useCurrentNavIndex(): number {
  const owner = useLocation({
    select: ({ pathname, search }) => {
      if (phrasesPages.has(pathname) || pathname.startsWith("/topics/")) {
        return "/phrases";
      }
      if (pathname === "/plans") {
        return "phrase" in search || "topic" in search ? "/phrases" : "/settings";
      }
      if (settingsPages.has(pathname)) return "/settings";
      return pathname;
    },
  });
  return navItems.findIndex(({ to }) => owner === to || (to !== "/" && owner.startsWith(`${to}/`)));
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

const phrasesPages = new Set(["/prices", "/answers", "/saved"]);
const settingsPages = new Set(["/privacy", "/terms", "/refund"]);

const solid = { fill: "currentColor", strokeWidth: 1.5 } as const;

const house = "M4 10.5L12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z";

const settingsGear =
  "M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z";

/**
 * The four root tabs. `filled(true)` plays the glyph's one-shot motion for the tab just opened.
 */
export const navItems = [
  {
    label: "Home",
    to: "/",
    outline: <path d={house} />,
    filled: (playing: boolean): ReactNode => (
      <g className={cn("origin-[12px_21px]", playing && "motion-safe:animate-tab-hop")}>
        <path {...solid} d={house} />
        <path
          fill="currentColor"
          stroke="none"
          d="M9.5 15h5v6.75h-5z"
          className={cn("origin-[9.5px_18px] scale-x-0", playing && "motion-safe:animate-tab-door")}
        />
      </g>
    ),
  },
  {
    label: "Phrases",
    to: "/phrases",
    outline: (
      <>
        <rect x="4" y="7" width="16" height="13" rx="2" />
        <path d="M7 4h10" />
      </>
    ),
    filled: (playing: boolean): ReactNode => (
      <>
        <path d="M7 4h10" className={playing ? "motion-safe:animate-tab-lid" : undefined} />
        <g className={cn("origin-[12px_20px]", playing && "motion-safe:animate-tab-card")}>
          <rect {...solid} x="4" y="7" width="16" height="13" rx="2" />
          <path
            d="M8 12h8M8 15.5h5"
            pathLength={1}
            strokeDasharray="1 2"
            className={cn(
              "stroke-tab-pill opacity-0 dark:stroke-muted",
              playing && "motion-safe:animate-tab-write",
            )}
          />
        </g>
      </>
    ),
  },
  {
    label: "Food",
    to: "/food",
    outline: (
      <>
        <path d="M3 11h18a9 9 0 0 1-18 0z" />
        <path data-steam="" d="M9 3v4M13 2v5M17 4l-3 4" />
      </>
    ),
    filled: (playing: boolean): ReactNode => (
      <>
        <path
          {...solid}
          d="M3 11h18a9 9 0 0 1-18 0z"
          className={cn("origin-[12px_20px]", playing && "motion-safe:animate-tab-bowl")}
        />
        {["M9 3v4", "M13 2v5", "M17 4l-3 4"].map((d, index) => (
          <path
            key={d}
            data-steam=""
            d={d}
            pathLength={1}
            strokeDasharray="1 0.9"
            style={{ animationDelay: `${index * 70}ms` }}
            className={playing ? "motion-safe:animate-tab-steam" : undefined}
          />
        ))}
      </>
    ),
  },
  {
    label: "Settings",
    to: "/settings",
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
  },
] as const satisfies readonly NavItem[];
