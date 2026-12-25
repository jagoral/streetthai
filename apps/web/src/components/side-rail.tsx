import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { isRendered } from "../lib/is-rendered.ts";
import { useOneShotEnd } from "../lib/one-shot.ts";
import { prefersReducedMotion } from "../lib/reduced-motion.ts";
import { cn } from "../lib/utils.ts";
import { keepFocus } from "../stage/stage-keys.ts";
import { NavGlyph, navItems, useCurrentNavIndex, type NavItem } from "./nav-items.tsx";
import { RailLogo } from "./rail-logo.tsx";

export interface SideRailProps {
  /** What stands at the bottom, such as signing in. */
  foot?: ReactNode;
}

/**
 * The desktop rail, on every screen from 64rem: each root tab is an icon over its name with a soft pill
 * behind the current one, which swells and plays its icon once when it opens.
 */
export function SideRail({ foot }: SideRailProps) {
  const current = useCurrentNavIndex();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-y-0 left-0 z-40 hidden w-24 flex-col items-center gap-3 overflow-x-hidden overflow-y-auto border-r border-border bg-background py-5 [scrollbar-width:none] lg:flex landing:hidden"
    >
      <RailLogo />
      <ul className="flex flex-col gap-2">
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

/** The classes of an item in the rail: a `RailPill` behind its icon and its name. */
export const railItemClassName =
  "group/item relative isolate flex h-16 w-20 flex-col items-center justify-center gap-1 rounded-[1.375rem] text-ui-xs font-medium text-muted-foreground transition-colors duration-150 ease-settle select-none hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground";

/** The classes of the glyph in a rail item, which grows a little with its pill. */
export const railGlyphClassName =
  "size-6 transition-[scale] duration-300 ease-spring group-hover/item:scale-110 group-active/item:scale-95 motion-reduce:scale-100!";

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
      className={cn(
        "absolute inset-0 -z-10 scale-85 overflow-hidden rounded-[inherit] bg-transparent transition-[background-color,scale] duration-300 ease-spring group-hover/item:scale-104 group-hover/item:bg-muted group-active/item:scale-97 group-active/item:duration-100 group-aria-[current=page]/item:scale-100 group-aria-[current=page]/item:bg-tab-pill group-hover/item:group-aria-[current=page]/item:scale-104 group-active/item:group-aria-[current=page]/item:scale-97 dark:group-hover/item:bg-card forced-colors:group-aria-[current=page]/item:outline-2 motion-reduce:scale-100!",
        swelling && "motion-safe:animate-rail-swell",
      )}
    >
      <span
        data-rail-light=""
        className="absolute inset-0 bg-[radial-gradient(circle_4rem_at_var(--light-x,50%)_var(--light-y,50%),color-mix(in_srgb,var(--ring)_24%,transparent),transparent)] opacity-0 transition-opacity duration-300 group-hover/item:opacity-100 dark:bg-[radial-gradient(circle_4rem_at_var(--light-x,50%)_var(--light-y,50%),#ffffff29,transparent)]"
      />
      <span
        data-rail-bloom=""
        className="absolute inset-0 bg-[radial-gradient(circle_5rem_at_var(--light-x,50%)_var(--light-y,50%),color-mix(in_srgb,var(--rail-glow)_70%,transparent),color-mix(in_srgb,var(--rail-glow)_25%,transparent))] opacity-0 transition-opacity duration-900 ease-out group-active/item:opacity-100 group-active/item:duration-75 dark:bg-[radial-gradient(circle_5rem_at_var(--light-x,50%)_var(--light-y,50%),color-mix(in_srgb,var(--rail-glow)_95%,transparent),color-mix(in_srgb,var(--rail-glow)_35%,transparent))]"
      />
    </span>
  );
}

/** Give it to a rail item as `onPointerMove`: the light in its pill follows the pointer. */
export function followPointer({ currentTarget, clientX, clientY }: PointerEvent<HTMLElement>) {
  const { left, top } = currentTarget.getBoundingClientRect();
  currentTarget.style.setProperty("--light-x", `${clientX - left}px`);
  currentTarget.style.setProperty("--light-y", `${clientY - top}px`);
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
