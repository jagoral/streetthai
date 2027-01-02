import type { HistoryState } from "@tanstack/react-router";
import { navItems } from "../components/nav-items.tsx";
import { depthInPlaces, isInPlaces } from "../features/three-places/where.ts";
import { landWithPlate, leaveWithPlate, settlePlate } from "./plate-travel.ts";
import { prefersReducedMotion } from "./reduced-motion.ts";
import { landWithTune, leaveWithTune, settleTune } from "./tune-travel.ts";

/** What the router says about a navigation, as far as a screen change needs it. */
export interface Navigation {
  readonly fromLocation?: Pick<Location, "pathname">;
  readonly toLocation: Pick<Location, "pathname"> & {
    readonly state?: Pick<HistoryState, "isWayBack">;
  };
}

/** A `viewTransition` of the router. */
export interface ScreenChange {
  readonly types: (navigation: Navigation) => string[] | false;
}

/** Whether the browser has just animated the change itself, after a swipe from the edge of the screen. */
let isShown = false;
let isShownNext = false;

/**
 * The screen change of every phone navigation, for the router's `defaultViewTransition`. A deeper screen
 * slides in over the last one and the way back slides it out, also one to a page that lies deeper. The tabs change in `useTabChange`.
 * A swipe from the edge of the screen has shown its own slide already, so nothing follows it. A browser
 * without view transition types gets no screen change.
 */
export function createScreenChange(page: Window): ScreenChange | undefined {
  if (!CSS.supports("selector(:active-view-transition-type(push))")) return undefined;
  page.addEventListener("popstate", (event) => {
    isShownNext = event.hasUAVisualTransition;
  });
  page.addEventListener("pointerdown", finishScreenChange, { capture: true });
  return { types: phoneTypes };
}

/**
 * Ends a running screen change at once. A touch does, because browsers give every tap during a view
 * transition to the page and not to the button under the finger. A change that has not drawn its first frame
 * answers with an `AbortError`, which is what was asked for.
 */
export function finishScreenChange(): void {
  const change = document.activeViewTransition;
  change?.ready.catch(() => {});
  change?.skipTransition();
}

/** Prepares a new screen for its picture. Call it on the router's `onRendered`. */
export function landScreen(): void {
  landWithTune();
  landWithPlate();
  document.documentElement.toggleAttribute("data-act-alone", !hasAct());
}

/** Whether the browser itself has shown the latest screen change. */
export function browserHasShown(): boolean {
  return isShown;
}

/**
 * The `viewTransition` of Start, which becomes Play on the next screen. Both have the `screen-act` class.
 * The way back, where Play becomes Start, needs no link to ask.
 */
export const carryChange: ScreenChange = {
  types: (navigation) => {
    const types = phoneTypes(navigation);
    return types === false || !hasAct() ? types : [...types, "carry"];
  },
};

/** What every link does without a `viewTransition` of its own. */
export const phoneChange: ScreenChange = { types: phoneTypes };

/** The `viewTransition` of a tab that changes the screen at once, also from a page below another tab. */
export const atOnce: ScreenChange = {
  types: (navigation) => {
    phoneTypes(navigation);
    return false;
  },
};

/** Whether screens move here: on a phone or a tablet, unless the Learner asks for reduced motion. */
export function movesOnPhone(): boolean {
  return !prefersReducedMotion() && window.matchMedia("(width < 1024px)").matches;
}

/** The view transition types between two paths, or `false` where the screen changes at once. */
export function screenChangeTypes(from: string, to: string): string[] | false {
  if (trimmed(to) === "/earlier" && depthOf(from) === 2) return ["push"];
  const step = depthOf(to) - depthOf(from);
  if (step === 0) return false;
  const becomesStart = step < 0 && isPhrase(from) && (to === "/" || to.startsWith("/topics/"));
  return [step > 0 ? "push" : "pop", ...(becomesStart ? ["carry"] : [])];
}

/** Whether the path is one of the root tabs, and not a page that opens from one. */
export function isTab(path: string): boolean {
  return tabs.includes(trimmed(path));
}

/** Whether the page shows the main button that a screen change carries. */
function hasAct(): boolean {
  return [...document.querySelectorAll(".screen-act")].some(
    (button) => button.getClientRects().length > 0,
  );
}

/** Whether the path is a phrase, one from earlier days, or a Build-up, which ends in one, also with a reply large. */
function isPhrase(path: string): boolean {
  return (
    path === "/earlier" || /^\/phrases\/(?!words(?:\/|$))(build\/)?[^/]+(\/replies)?$/.test(path)
  );
}

const tabs: readonly string[] = navItems.map(({ to }) => to);

function phoneTypes({ fromLocation, toLocation }: Navigation): string[] | false {
  settleTune();
  settlePlate();
  isShown = isShownNext;
  isShownNext = false;
  if (fromLocation === undefined || isShown || prefersReducedMotion()) return false;
  const [from, to] = [trimmed(fromLocation.pathname), trimmed(toLocation.pathname)];
  if (leaveWithPlate(from, to)) return ["dish", to === "/food" ? "dish-out" : "dish-in"];
  if (!movesOnPhone()) return false;
  const ways = screenChangeTypes(from, to);
  const isBack = toLocation.state?.isWayBack === true;
  const all = ways !== false && isBack ? ways.map((way) => (way === "push" ? "pop" : way)) : ways;
  if (all === false) return false;
  const types = hasAct() ? all : all.filter((type) => type !== "carry");
  if (!leaveWithTune(from, to, types.includes("push"))) return types;
  return [...types, "tune", ...(to === "/" ? ["home"] : [])];
}

/** How many screens lie under this one. A Word Set lies between its list and the phrase it ends on, and Listen to prices over the set that leads there, with Listen to answers beside it. The phrases from earlier days lead on to the next one. The Paywall, the intro, the first conversation and the legal pages open from any other. */
function depthOf(path: string): number {
  const at = trimmed(path);
  if (isInPlaces(at)) return depthInPlaces(at);
  if (isTab(at)) return 0;
  if (at.startsWith("/phrases/words/")) return 1.5;
  if (at === "/prices" || at === "/answers" || at === "/stall") return 1.75;
  if (at === "/earlier") return 1.9;
  if (isPhrase(at)) return 2;
  if (at === "/polite-word") return 3;
  if (at === "/plans" || at === "/sounds" || at === "/hello") return 4;
  if (/^\/(privacy|terms|refund)$/.test(at)) return 5;
  return 1;
}

function trimmed(path: string): string {
  return path.replace(/(?<=.)\/$/, "");
}
