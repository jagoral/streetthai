import { designTokensCss } from "@streetthai/ui";
import { afterEach, beforeAll, beforeEach, expect, test } from "vitest";
import { cdp, page } from "vitest/browser";
import { landWithPlate, leaveWithPlate, settlePlate } from "../src/lib/plate-travel.ts";
import { finishScreenChange } from "../src/lib/screen-change.ts";
import foodCss from "../src/features/food/table.css?inline";
import globalCss from "../src/styles.css?inline";

const menu = "/food";
const dish = "/food/pad-kra-pao";

/** Keeps a screen change on the frame that the test chooses. */
const held = `::view-transition-group(*), ::view-transition-image-pair(*), ::view-transition-old(*), ::view-transition-new(*) {
  animation-play-state: paused !important;
}`;

beforeAll(() => {
  const style = document.createElement("style");
  style.textContent = `${designTokensCss}${globalCss}${foodCss}${held}`;
  document.head.append(style);
});

beforeEach(async () => {
  await page.viewport(390, 844);
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "no-preference" }],
  });
});

afterEach(async () => {
  finishScreenChange();
  settlePlate();
  document.querySelector("main")?.remove();
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });
});

test.each([
  ["into a dish", "dish-in", menu, dish, true],
  ["back to its card on Food", "dish-out", dish, menu, true],
  ["back to a dish without a cloth on Food", "dish-out", dish, menu, false],
] as const)(
  "%s, everything that leaves fades for good",
  async (_, type, from, to, landsOnCloth) => {
    show(from, landsOnCloth);
    expect(leaveWithPlate(from, to)).toBe(true);
    const change = document.startViewTransition({
      types: ["dish", type],
      update() {
        show(to, landsOnCloth);
        landWithPlate();
      },
    });
    await change.ready;
    for (const animation of document.getAnimations())
      animation.currentTime = Number(animation.effect?.getComputedTiming().endTime ?? 0);

    const parts = pictures();
    expect(parts).toContain("old(dish-plate)");
    expect(parts).toContain("old(dish-cloth)");
    expect(parts.filter((part) => part.startsWith("old") && opacityOf(part) > 0)).toEqual([]);
    expect(parts.filter((part) => part.startsWith("new") && opacityOf(part) < 1)).toEqual([]);
  },
);

test.each([
  ["on the cloth travels whole", "position: absolute; top: 0", "A"],
  ["under the cloth stays behind", "display: block", "DIV"],
])("a card with its words %s", (_, style, travels) => {
  const screen = document.createElement("main");
  screen.innerHTML = card(style);
  document.body.append(screen);
  expect(leaveWithPlate(menu, dish)).toBe(true);
  const named = [...screen.querySelectorAll<HTMLElement>("*")].filter(
    (part) => part.style.viewTransitionName === "dish-cloth",
  );
  expect(named.map(({ tagName }) => tagName)).toEqual([travels]);
  settlePlate();
  expect(named.map((part) => part.style.viewTransitionName)).toEqual([""]);
});

const plate = '<div data-plate="pad-kra-pao" style="width: 90px; height: 90px">plate</div>';

/** Replaces the screen: the page of a dish, or Food with its card, or with its plate alone. */
function show(path: string, isOnCloth: boolean): void {
  document.querySelector("main")?.remove();
  const screen = document.createElement("main");
  if (path === dish) screen.innerHTML = cloth(`${plate}<button>Less oil</button>`);
  else if (isOnCloth) screen.innerHTML = card("position: absolute; top: 0");
  else screen.innerHTML = plate;
  document.body.append(screen);
}

/** The card of a dish, with its words where `style` puts them. */
function card(style: string): string {
  return `<a data-dish="pad-kra-pao" style="display: block; position: relative">${cloth(plate)}<b style="${style}">Pad kra pao</b></a>`;
}

function cloth(inside: string): string {
  return `<div data-cloth="pad-kra-pao" style="padding: 40px">${inside}</div>`;
}

/** The pictures that the running screen change shows, such as `old(dish-cloth)`. */
function pictures(): readonly string[] {
  const parts = document.getAnimations().flatMap(({ effect }) => {
    const pseudo = effect instanceof KeyframeEffect ? effect.pseudoElement : null;
    return /^::view-transition-((?:old|new)\(.+\))$/.exec(pseudo ?? "")?.[1] ?? [];
  });
  return [...new Set(parts)];
}

function opacityOf(part: string): number {
  return Number(getComputedStyle(document.documentElement, `::view-transition-${part}`).opacity);
}
