import { Link, type HistoryState, type LinkProps } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { isRendered } from "../lib/is-rendered.ts";
import { useOneShotEnd } from "../lib/one-shot.ts";
import { prefersReducedMotion } from "../lib/reduced-motion.ts";
import { cn } from "../lib/utils.ts";
import { keepFocus } from "../stage/stage-keys.ts";
import { NavGlyph, type NavItem } from "./nav-items.tsx";
import { RailLogo } from "./rail-logo.tsx";

export interface SideRailProps {
  items: readonly NavItem[];
  /** The index of the marked item, or -1. */
  current: number;
  /** What stands at the bottom, such as signing in. */
  foot?: ReactNode;
  /** Where the logo leads, unless it is *Today*. */
  home?: LinkProps["to"];
}

/**
 * The desktop rail, on every screen from 1024px: each root tab is an icon over its name with a soft pill
 * behind the current one, which swells and plays its icon once when it opens.
 */
export function SideRail({ items, current, foot, home }: SideRailProps) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-y-0 left-0 z-40 hidden w-24 flex-col items-center gap-3 overflow-x-hidden overflow-y-auto border-r border-border bg-background py-5 [scrollbar-width:none] lg:flex landing:hidden"
    >
      <RailLogo to={home} />
      <ul className="flex flex-col gap-2">
        {items.map((item, index) => (
          <li key={item.to}>
            <RailTab item={item} active={index === current} />
          </li>
        ))}
      </ul>
      {foot !== undefined && <div className="mt-auto pt-3">{foot}</div>}
    </nav>
  );
}

/** The classes of an item in the rail: a `RailPill` behind its icon and its name. */
export const railItemClassName = "rail-item group/item";

/** The classes of the glyph in a rail item, which grows a little with its pill. */
export const railGlyphClassName = "rail-glyph";

export interface RailPillProps {
  /** Swells once past its size, for the item that has just opened. */
  swelling?: boolean;
}

/**
 * The soft pill behind an item in the rail. It grows in under the pointer with a light that follows it,
 * and a press blooms in blue from the same point, which then fades. The item moves the light
 * with `followPointer`.
 */
export function RailPill({ swelling = false }: RailPillProps) {
  return (
    <span
      data-rail-pill=""
      aria-hidden="true"
      className={cn("rail-pill", swelling && "motion-safe:animate-rail-swell")}
    >
      <span data-rail-light="" className="rail-light" />
      <span data-rail-bloom="" className="rail-bloom" />
    </span>
  );
}

/** Give it to a rail item as `onPointerMove`: the light in its pill follows the pointer. */
export function followPointer({ currentTarget, clientX, clientY }: PointerEvent<HTMLElement>) {
  const { left, top } = currentTarget.getBoundingClientRect();
  currentTarget.style.setProperty("--light-x", `${clientX - left}px`);
  currentTarget.style.setProperty("--light-y", `${clientY - top}px`);
}

export interface RailTabProps {
  item: NavItem;
  active: boolean;
  /** What the page that it opens learns, such as the way back. */
  state?: HistoryState;
}

export function RailTab({ item: { label, to, outline, filled }, active, ...link }: RailTabProps) {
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
      {...link}
      activeOptions={{ exact: true }}
      aria-current={active ? "page" : undefined}
      activeProps={{}}
      onMouseDown={keepFocus}
      onPointerMove={followPointer}
      className={railItemClassName}
    >
      <RailPill swelling={opened} />
      <NavGlyph strokeWidth={2} className={railGlyphClassName}>
        {active ? filled(opened) : outline}
      </NavGlyph>
      {label}
    </Link>
  );
}
