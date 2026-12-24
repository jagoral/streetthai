import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { isRendered } from "../lib/is-rendered.ts";
import { useOneShotEnd } from "../lib/one-shot.ts";
import { prefersReducedMotion } from "../lib/reduced-motion.ts";
import { keepFocus } from "../stage/stage-keys.ts";
import { LogoMark } from "./logo-mark.tsx";
import { NavGlyph, navItems, useCurrentNavIndex, type NavItem } from "./nav-items.tsx";

export interface SideRailProps {
  /** What stands at the bottom, such as signing in. */
  foot?: ReactNode;
}

/**
 * The desktop rail, on every screen from 64rem: each root tab is an icon over its name with a soft pill
 * behind the current one, which plays its icon once when it opens.
 */
export function SideRail({ foot }: SideRailProps) {
  const current = useCurrentNavIndex();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-y-0 left-0 z-40 hidden w-24 flex-col items-center gap-3 overflow-y-auto border-r border-border bg-background px-2 py-5 lg:flex"
    >
      <Link
        to="/"
        aria-label="StreetThai"
        tabIndex={-1}
        onMouseDown={keepFocus}
        className="mb-4 flex h-13 shrink-0 items-center justify-center rounded-xl px-2"
      >
        <LogoMark className="h-[2.025rem] w-[2.55rem]" />
      </Link>
      <ul className="flex flex-col gap-3">
        {navItems.map((item, index) => (
          <li key={item.to}>
            <RailTab item={item} active={index === current} />
          </li>
        ))}
      </ul>
      {foot !== undefined && <div className="mt-auto pt-3">{foot}</div>}
    </nav>
  );
}

/** The classes of an item in the rail: its icon in a `RailPill`, over its name. */
export const railItemClassName =
  "group/item flex w-20 flex-col items-center gap-1.25 rounded-2xl py-0.75 text-ui-xs font-medium text-muted-foreground transition-colors duration-150 ease-settle hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground";

export interface RailPillProps {
  children: ReactNode;
}

/** The soft pill behind an icon in the rail. */
export function RailPill({ children }: RailPillProps) {
  return (
    <span
      data-rail-pill=""
      className="flex h-10 w-15 items-center justify-center rounded-full transition-[background-color,scale] duration-150 ease-settle group-hover/item:bg-muted group-active/item:scale-96 group-aria-[current=page]/item:bg-tab-pill dark:group-hover/item:bg-card forced-colors:group-aria-[current=page]/item:outline-2 motion-reduce:group-active/item:scale-100"
    >
      {children}
    </span>
  );
}

interface RailTabProps {
  item: NavItem;
  active: boolean;
}

function RailTab({ item: { label, to, outline, filled }, active }: RailTabProps) {
  const [opened, setOpened] = useState(false);
  const wasActive = useRef(active);
  const tab = useRef<HTMLAnchorElement>(null);

  useOneShotEnd(
    tab,
    useCallback(() => setOpened(false), []),
  );

  useEffect(() => {
    if (wasActive.current === active) return;
    wasActive.current = active;
    setOpened(active && isRendered(tab.current) && !prefersReducedMotion());
  }, [active]);

  return (
    <Link
      ref={tab}
      to={to}
      aria-current={active ? "page" : undefined}
      activeProps={{}}
      onMouseDown={keepFocus}
      className={railItemClassName}
    >
      <RailPill>
        <NavGlyph strokeWidth={2} className="size-6">
          {active ? filled(opened) : outline}
        </NavGlyph>
      </RailPill>
      {label}
    </Link>
  );
}
