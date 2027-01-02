import { Link, useChildMatches, useLocation } from "@tanstack/react-router";
import { useSpring, useTransform, useVelocity } from "motion/react";
import { useCallback, useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { isRendered } from "../lib/is-rendered.ts";
import { useOneShotEnd } from "../lib/one-shot.ts";
import { prefersReducedMotion } from "../lib/reduced-motion.ts";
import type { ScreenChange } from "../lib/screen-change.ts";
import { travelSpring, travelStretch } from "../lib/travel.ts";
import { useLiveStyle } from "../lib/use-live-style.ts";
import { cn } from "../lib/utils.ts";
import { NavGlyph, navItems, useCurrentNavIndex, type NavItem } from "./nav-items.tsx";

export interface TabBarProps {
  items: readonly NavItem[];
  /** The index of the tab that the lens marks, or -1. */
  current: number;
  /** Hears a tap on a tab, also on the open one. */
  onTap?: (tab: number) => void;
  /** How the screen changes, when it is not the way of the router. */
  change?: ScreenChange;
}

/**
 * The floating liquid-glass capsule that links the root tabs. One lens marks the current tab
 * (pill, filled icon, semibold label): on a tab change it lifts into clear glass that magnifies the
 * tabs it passes over, springs to the new tab and settles back into the pill. The icon answers a tap with
 * one act. It starts again on every tap, also on the open tab, and never without one.
 */
export function TabBar({ items, current, onTap, change }: TabBarProps) {
  const [act, setAct] = useState<TabAct | undefined>(undefined);
  const nav = useRef<HTMLElement>(null);

  useOneShotEnd(
    nav,
    useCallback(() => setAct(undefined), []),
  );

  function startAct(tab: number) {
    if (prefersReducedMotion()) return;
    setAct((last) => ({ tab, run: (last?.run ?? 0) + 1 }));
  }

  return (
    <nav
      ref={nav}
      aria-label="Main"
      data-slot="tab-bar"
      className="landing:hidden @container fixed right-(--tab-inset-right) bottom-(--tab-bottom) left-(--tab-inset-left) z-40 mx-auto flex min-h-(--tab-bar-h) max-w-105 rounded-full bg-tab-glass p-1.5 shadow-[inset_0_1px_0_#ffffff,0_0_0_1px_#112d4e0f,0_8px_24px_#112d4e1a,0_1px_3px_#112d4e0f] backdrop-blur-[24px] backdrop-saturate-150 lg:hidden dark:shadow-[inset_0_1px_0_#ffffff1a,inset_0_0_0_1px_#ffffff0f,0_12px_32px_#00000080,0_2px_6px_#00000059]"
    >
      <div className="group/tabs relative flex min-w-0 flex-1">
        {items.map(({ label, to, outline, filled }, index) => (
          <Link
            key={to}
            to={to}
            {...(change !== undefined && { viewTransition: change })}
            activeOptions={{ exact: index === 0 }}
            onClick={() => {
              startAct(index);
              onTap?.(index);
            }}
            className="group/tab touch-control flex min-h-12 min-w-0 flex-1 basis-0 rounded-full font-medium text-tab-inactive"
          >
            <TabFace label={label} act={actOf(act, index)} actClassName={items[index]?.act}>
              {act?.tab === index ? filled(false) : outline}
            </TabFace>
          </Link>
        ))}
        {current >= 0 && <TabLens items={items} current={current} act={act} />}
      </div>
    </nav>
  );
}

/**
 * The tab of today that the lens marks. It answers a tap on a tab at once. When a screen without the bar opens, it
 * stays, so the bar leaves with its own tab still marked.
 */
export function useTabIndex(): number {
  const owner = useCurrentNavIndex();
  const ahead = indexOfTab(useLocation({ select: ({ pathname }) => pathname }));
  const here = indexOfTab(useChildMatches({ select: ([match]) => match?.fullPath }));
  return [ahead, here].find((index) => index >= 0) ?? owner;
}

function indexOfTab(path: string | undefined): number {
  return navItems.findIndex(({ to }) => to === path);
}

interface TabAct {
  readonly tab: number;
  /** Counts the taps, so that a new one starts the act from the beginning. */
  readonly run: number;
}

interface TabLensProps extends Pick<TabBarProps, "items"> {
  current: number;
  act: TabAct | undefined;
}

function TabLens({ items, current, act }: TabLensProps) {
  const [start] = useState(current);
  const [travel, setTravel] = useState<LensTravel>("resting");
  const slider = useRef<HTMLSpanElement>(null);
  const glass = useRef<HTMLSpanElement>(null);
  const stretched = useRef<HTMLSpanElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const row = useRef<HTMLSpanElement>(null);
  const edgeRow = useRef<HTMLSpanElement>(null);
  const centre = useRef<HTMLSpanElement>(null);
  const edge = useRef<HTMLSpanElement>(null);
  const rim = useRef<HTMLSpanElement>(null);
  const position = useSpring(start, travelSpring);
  const lift = useSpring(0, liftSpring);
  const speed = useVelocity(position);
  const stretch = useTransform(speed, travelStretch);
  const refraction = useTransform(() => lift.get() * Math.min(Math.abs(speed.get()) / 4, 1));

  useLiveStyle(slider, position, slide);
  useLiveStyle(row, position, counterSlide);
  useLiveStyle(edgeRow, position, counterSlide);
  useLiveStyle(edge, refraction, fadeIn);
  useLiveStyle(centre, refraction, softenEdges);
  useLiveStyle(glass, lift, magnify);
  useLiveStyle(stretched, stretch, squash);
  useLiveStyle(pill, lift, fadeOut);
  useLiveStyle(rim, lift, fadeIn);

  useEffect(() => {
    if (position.get() === current || prefersReducedMotion() || !isRendered(slider.current)) {
      position.jump(current);
      lift.jump(0);
      setTravel("resting");
      return;
    }
    setTravel("lifted");
    lift.set(1);
    position.set(current);
    const stopWatching = position.on("change", (slot) => {
      if (Math.abs(slot - current) > landingZone) return;
      stopWatching();
      setTravel("resting");
      lift.set(0);
    });
    return stopWatching;
  }, [current, lift, position]);

  return (
    <span
      ref={slider}
      aria-hidden="true"
      data-tab-lens={travel}
      style={{ transform: `translateX(${start * 100}%)`, width: `${100 / items.length}%` }}
      className="pointer-events-none absolute inset-y-0 left-0"
    >
      <span ref={glass} className="absolute inset-0">
        <span
          ref={stretched}
          className="absolute inset-0 transition-[scale] duration-120 ease-settle group-has-[a[aria-current=page]:active]/tabs:scale-96 motion-reduce:scale-100!"
        >
          <span className="absolute inset-0 overflow-hidden rounded-full bg-[rgb(from_var(--tab-glass)_r_g_b_/_1)]">
            <span className="absolute inset-0 bg-linear-to-b from-card to-muted" />
            <span ref={pill} data-tab-pill="" className="absolute inset-0 bg-tab-pill" />
            <span ref={centre} className="absolute inset-0">
              <LensRow ref={row} items={items} start={start} act={act} />
            </span>
            <span
              ref={edge}
              className="absolute inset-0 scale-110 opacity-0 [filter:drop-shadow(1.5px_0_var(--tab-lens-cool))_drop-shadow(-1.5px_0_var(--tab-lens-warm))] [mask-image:linear-gradient(to_right,#000_10%,transparent_16%,transparent_84%,#000_90%)]"
            >
              <LensRow ref={edgeRow} items={items} start={start} />
            </span>
          </span>
          <span
            ref={rim}
            className="absolute inset-0 rounded-full opacity-0 shadow-[inset_0_1.5px_1px_#ffffff,inset_0_0_7px_1px_#112d4e1f,inset_0_-3px_5px_#112d4e1a,0_0_0_0.5px_#112d4e40,0_6px_16px_#112d4e2b] dark:shadow-[inset_0_1.5px_1px_#ffffff5c,inset_0_0_8px_1px_#ffffff1a,inset_0_-2px_4px_#ffffff1f,0_0_0_0.5px_#ffffff42,0_6px_16px_#00000099]"
          />
          <span className="absolute inset-0 hidden rounded-full border-2 border-[Highlight] forced-colors:block" />
        </span>
      </span>
    </span>
  );
}

interface LensRowProps extends Pick<TabBarProps, "items"> {
  ref: Ref<HTMLSpanElement>;
  start: number;
  act?: TabAct | undefined;
}

function LensRow({ ref, items, start, act }: LensRowProps) {
  return (
    <span
      ref={ref}
      style={{ transform: `translateX(${start * -100}%)` }}
      className="absolute inset-0 flex font-semibold text-foreground"
    >
      {items.map(({ label, to, filled, act: actClassName }, index) => (
        <span key={to} className="flex w-full shrink-0">
          <TabFace label={label} act={actOf(act, index)} actClassName={actClassName}>
            {filled(false)}
          </TabFace>
        </span>
      ))}
    </span>
  );
}

interface TabFaceProps {
  label: string;
  /** The running act of this tab. */
  act: TabAct | undefined;
  actClassName: string | undefined;
  children: ReactNode;
}

function TabFace({ label, act, actClassName, children }: TabFaceProps) {
  return (
    <span className="flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 transition-[scale] duration-120 ease-settle group-active/tab:scale-96 motion-reduce:group-active/tab:scale-100 text-[min(0.75rem,4.62cqi)]/[1.1667] tracking-[0.01em]">
      <NavGlyph
        key={act?.run}
        className={cn(
          "size-6 shrink-0 overflow-visible",
          act !== undefined && ["text-foreground", actClassName],
        )}
      >
        {children}
      </NavGlyph>
      <span className="max-w-full truncate px-1 @max-[260px]:sr-only">{label}</span>
    </span>
  );
}

type LensTravel = "resting" | "lifted";

function actOf(act: TabAct | undefined, tab: number): TabAct | undefined {
  return act?.tab === tab ? act : undefined;
}

const lensLift = 0.18;

const landingZone = 0.06;

const liftSpring = { visualDuration: 0.14, bounce: 0 };

function slide(element: HTMLElement, slot: number): void {
  element.style.transform = `translateX(${slot * 100}%)`;
}

function counterSlide(element: HTMLElement, slot: number): void {
  element.style.transform = `translateX(${slot * -100}%)`;
}

function magnify(element: HTMLElement, lift: number): void {
  element.style.transform = `scale(${1 + lift * lensLift})`;
}

function squash(element: HTMLElement, amount: number): void {
  element.style.transform = `scale(${1 + amount}, ${1 - amount / 2})`;
}

function fadeIn(element: HTMLElement, amount: number): void {
  element.style.opacity = `${amount}`;
}

function fadeOut(element: HTMLElement, amount: number): void {
  element.style.opacity = `${1 - amount}`;
}

function softenEdges(element: HTMLElement, refraction: number): void {
  const edgeAlpha = 1 - Math.min(Math.max(refraction, 0), 1);
  const rim = `rgb(0 0 0 / ${edgeAlpha})`;
  element.style.maskImage = `linear-gradient(to right, ${rim} 10%, #000 16%, #000 84%, ${rim} 90%)`;
}
