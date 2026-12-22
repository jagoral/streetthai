import { Link } from "@tanstack/react-router";
import { useSpring } from "motion/react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { isRendered } from "../lib/is-rendered.ts";
import { useOneShotEnd } from "../lib/one-shot.ts";
import { prefersReducedMotion } from "../lib/reduced-motion.ts";
import { useLiveStyle } from "../lib/use-live-style.ts";
import { cn } from "../lib/utils.ts";
import { LoopMark } from "./loop-mark.tsx";
import { NavGlyph, navItems, useCurrentNavIndex, type NavItem } from "./nav-items.tsx";
import { useRailCollapse } from "./rail-collapse.tsx";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip.tsx";

/**
 * The desktop rail that replaces the tab bar from 64rem (TOM-51): a soft pill per root tab, lit by a
 * light that follows the cursor and blooms from the click into the current tab's fill. It collapses
 * to icons with tooltips; icons and rows never move between the two widths.
 */
export function SideRail() {
  const current = useCurrentNavIndex();
  const { collapsed, toggle } = useRailCollapse();
  const toggleLabel = collapsed ? "Expand sidebar" : "Collapse sidebar";

  return (
    <TooltipProvider>
      <nav
        aria-label="Main"
        className="fixed inset-y-0 left-0 z-40 hidden w-60 overflow-x-hidden overflow-y-auto bg-background transition-[clip-path] duration-260 ease-settle [clip-path:inset(0)] lg:block rail-collapsed:[clip-path:inset(0_--spacing(42)_0_0)]"
      >
        <div className="flex h-16 items-center gap-1 pl-3.5">
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  aria-label="Sidebar"
                  aria-expanded={!collapsed}
                  onClick={toggle}
                  className="flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-[background-color,scale] duration-150 ease-settle hover:bg-muted active:scale-95"
                >
                  <NavGlyph className="size-5" strokeWidth={2}>
                    <rect x="3" y="4" width="18" height="16" rx="2.5" />
                    <path
                      d="M9.5 4v16"
                      className="transition-[translate] duration-260 ease-settle rail-collapsed:-translate-x-[2px]"
                    />
                  </NavGlyph>
                </button>
              }
            />
            <TooltipContent>{toggleLabel}</TooltipContent>
          </Tooltip>
          <Link
            to="/"
            aria-label="StreetThai"
            className="flex min-h-11 items-center gap-1.5 rounded-xl px-1 text-ui-md font-medium text-foreground transition-[opacity,visibility] duration-150 ease-settle rail-collapsed:invisible rail-collapsed:opacity-0"
          >
            <LoopMark className="h-[1.859rem] w-[2.168rem]" />
            StreetThai
          </Link>
        </div>
        <ul className="flex flex-col gap-1 px-3.5 pt-2 pb-3.5">
          {navItems.map((item, index) => (
            <li key={item.to}>
              <RailItem item={item} active={index === current} collapsed={collapsed} />
            </li>
          ))}
        </ul>
      </nav>
      <span
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 left-0 z-40 hidden w-60 border-r border-input/40 transition-[translate] duration-260 ease-settle lg:block rail-collapsed:-translate-x-42"
      />
    </TooltipProvider>
  );
}

interface RailItemProps {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
}

function RailItem({ item: { label, to, outline, filled }, active, collapsed }: RailItemProps) {
  const [opened, setOpened] = useState(false);
  const wasActive = useRef(active);
  const lightLane = useRef<HTMLSpanElement>(null);
  const row = useRef<HTMLAnchorElement>(null);
  const light = useRef<HTMLSpanElement>(null);
  const bloom = useRef<HTMLSpanElement>(null);
  const lightX = useSpring(iconCentre, lightSpring);
  const lightY = useSpring(iconCentre, lightSpring);

  useOneShotEnd(
    row,
    useCallback(() => setOpened(false), []),
  );
  useLiveStyle(light, lightX, glideAcross);
  useLiveStyle(lightLane, lightY, glideDown);

  useEffect(() => {
    if (wasActive.current === active) return;
    wasActive.current = active;
    setOpened(active && isRendered(bloom.current) && !prefersReducedMotion());
  }, [active]);

  function followPointer(event: PointerEvent<HTMLAnchorElement>) {
    const { x, y } = pointWithin(event);
    lightX.set(x);
    lightY.set(y);
  }

  function placeLight(event: PointerEvent<HTMLAnchorElement>) {
    const { x, y } = pointWithin(event);
    lightX.jump(x);
    lightY.jump(y);
  }

  function bloomFrom(event: MouseEvent<HTMLAnchorElement>) {
    if (bloom.current === null) return;
    const fromKeyboard = event.detail === 0;
    const { x, y } = fromKeyboard ? { x: iconCentre, y: iconCentre } : pointWithin(event);
    moveAcross(bloom.current, x);
    moveDown(bloom.current, y);
  }

  return (
    <Tooltip disabled={!collapsed}>
      <TooltipTrigger
        render={
          <Link
            ref={row}
            to={to}
            activeOptions={{ exact: to === "/" }}
            onPointerEnter={placeLight}
            onPointerMove={followPointer}
            onClick={bloomFrom}
            className="group/item relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-ui-md text-muted-foreground transition-colors duration-150 ease-settle hover:text-foreground aria-[current=page]:font-medium aria-[current=page]:text-foreground rail-collapsed:w-11"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-53 transition-[clip-path] duration-260 ease-settle [clip-path:inset(0_round_calc(var(--radius)*1.4))] motion-reduce:group-hover/item:bg-muted rail-collapsed:[clip-path:inset(0_--spacing(42)_0_0_round_calc(var(--radius)*1.4))]"
            >
              <span
                data-rail-pill=""
                className="absolute inset-0 bg-tab-pill opacity-0 transition-opacity duration-200 ease-settle group-aria-[current=page]/item:opacity-100 group-aria-[current=page]/item:duration-300"
              />
              <span ref={lightLane} className="absolute inset-0">
                <span
                  ref={light}
                  className="absolute -mt-30 -ml-30 size-60 rounded-full bg-radial from-tab-pill to-transparent to-70% opacity-0 transition-opacity dark:from-primary/16 duration-300 ease-settle group-hover/item:opacity-100 motion-reduce:hidden"
                />
              </span>
              <span
                ref={bloom}
                className={cn(
                  "absolute top-5.5 left-5.5 -mt-60 -ml-60 size-120 rounded-full bg-radial from-tab-pill from-30% to-transparent to-70% opacity-0 dark:from-primary/20 dark:from-15%",
                  opened && "motion-safe:animate-rail-bloom",
                )}
              />
              {active && (
                <span className="absolute inset-0 hidden rounded-xl border-2 border-[Highlight] forced-colors:block" />
              )}
            </span>
            <NavGlyph
              strokeWidth={1.9}
              className="relative size-5 shrink-0 transition-[scale] duration-200 ease-settle group-hover/item:scale-110 group-active/item:scale-95"
            >
              {active ? filled(opened) : outline}
            </NavGlyph>
            <span className="pointer-events-none relative transition-[opacity,translate] duration-200 ease-settle group-hover/item:translate-x-0.5 rail-collapsed:opacity-0">
              {label}
            </span>
          </Link>
        }
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

const iconCentre = 22;

const lightSpring = { visualDuration: 0.12, bounce: 0 };

interface RowPoint {
  x: number;
  y: number;
}

function pointWithin(event: MouseEvent<HTMLAnchorElement>): RowPoint {
  const box = event.currentTarget.getBoundingClientRect();
  return { x: event.clientX - box.left, y: event.clientY - box.top };
}

function moveAcross(element: HTMLElement, x: number): void {
  element.style.left = `${x}px`;
}

function moveDown(element: HTMLElement, y: number): void {
  element.style.top = `${y}px`;
}

function glideAcross(element: HTMLElement, x: number): void {
  element.style.transform = `translateX(${x}px)`;
}

function glideDown(element: HTMLElement, y: number): void {
  element.style.transform = `translateY(${y}px)`;
}
