import { designTokensCss } from "@streetthai/ui";
import { Link } from "@tanstack/react-router";
import { afterEach, beforeAll, beforeEach, expect, test } from "vitest";
import { cdp, page } from "vitest/browser";
import { ToneSyllables } from "../src/components/tone-syllables.tsx";
import { createScreenChange, finishScreenChange, landScreen } from "../src/lib/screen-change.ts";
import { landWithTune, leaveWithTune, settleTune, tuneOf } from "../src/lib/tune-travel.ts";
import globalCss from "../src/styles.css?inline";
import { mountRoutes, type MountedRoutes } from "./router-harness.tsx";

const mounted: MountedRoutes[] = [];
const screens: HTMLElement[] = [];

beforeAll(() => {
  const style = document.createElement("style");
  style.textContent = `${designTokensCss}${globalCss}`;
  document.head.append(style);
});

beforeEach(async () => {
  await page.viewport(414, 896);
});

afterEach(async () => {
  finishScreenChange();
  settleTune();
  for (const routes of mounted.splice(0)) routes.unmount();
  for (const screen of screens.splice(0)) screen.remove();
  await setMotion("reduce");
});

test.each([
  ["/phrases/hello", "phrases/hello"],
  ["/phrases/hello/replies", "phrases/hello"],
  ["/topics/first-days", "topics/first-days"],
  ["/food/pad-thai", "food/pad-thai"],
  ["/phrases/build/want", undefined],
  ["/phrases/build/want/replies", undefined],
  ["/hello", "hello"],
  ["/phrases", undefined],
  ["/settings/help", undefined],
])("the screen %s is about %s", (path, tune) => {
  expect(tuneOf(path)).toBe(tune);
});

test("each word, each stroke and the ring leave and land under names of their own", () => {
  show(line({ rows: [["a", "b"]], ring: true }));
  expect(leaveWithTune("/topics/t", "/phrases/p", true)).toBe(true);
  const names = ["tune-ball-0", "tune-stroke-0", "tune-stroke-1", "tune-word-0", "tune-word-1"];
  expect(travelling()).toEqual(names);

  show(line({ rows: [["a", "b"]], ring: true }));
  landWithTune();
  expect(travelling()).toEqual(names);

  settleTune();
  expect(travelling()).toEqual([]);
});

test("a ball that stands outside of its line flies too", () => {
  show(line({ rows: [["a"]], ring: true }));
  expect(leaveWithTune("/topics/t", "/phrases/p", true)).toBe(true);
  show(line({ rows: [["a"]], ring: false }));
  const place = document.querySelector<HTMLElement>("[data-tune]");
  const ball = document.createElement("span");
  ball.dataset["tuneBall"] = place?.dataset["tune"] ?? "";
  screens.push(ball);
  document.body.append(ball);
  landWithTune();
  expect(ball.style.getPropertyValue("--tune")).toBe("tune-ball-0");
});

test("a syllable that stands in another row on the next screen stays with its screen", () => {
  show(line({ rows: [["a", "b", "c"]] }));
  leaveWithTune("/food", "/phrases/p", true);

  show(line({ rows: [["a", "b"], ["c"]] }));
  landWithTune();

  expect(travelling()).toEqual(["tune-stroke-0", "tune-stroke-1", "tune-word-0", "tune-word-1"]);
});

test("a ring that only the next screen has lands too", () => {
  show(line({ rows: [["a"]] }));
  leaveWithTune("/food", "/phrases/p", true);
  show(line({ rows: [["a"]], ring: true }));
  landWithTune();
  expect(travelling()).toContain("tune-ball-0");
});

test.each([
  { name: "the tab bar", bar: '<nav data-slot="tab-bar"></nav>', place: "bottom: 0" },
  { name: "Start", bar: '<div data-slot="screen-footer"></div>', place: "bottom: 0" },
  { name: "the status bar", bar: '<div data-slot="status-bar-ground"></div>', place: "top: 0" },
])("a line that $name covers does not travel", ({ bar, place }) => {
  show(line({ rows: [["a"]] }), bar);
  const cover = screens[0]?.lastElementChild;
  if (!(cover instanceof HTMLElement)) throw new Error("nothing covers the line");
  cover.style.cssText = `position: fixed; inset-inline: 0; ${place}; height: 890px`;
  expect(leaveWithTune("/food", "/phrases/p", true)).toBe(false);
  expect(travelling()).toEqual([]);
});

test("back to Home only the ball travels, to where its ride starts", () => {
  show(line({ rows: [["a"]], ring: true }));
  leaveWithTune("/phrases/p", "/", false);
  expect(travelling()).toEqual(["tune-ball-0"]);

  show('<span data-slot="path-ball">.</span>');
  landWithTune();
  expect(travelling()).toEqual(["tune-ball-0"]);
});

test("a long line waits no longer than a short one, and the way back does not wait", () => {
  show(line({ rows: [["a", "b", "c"]] }));
  leaveWithTune("/food", "/phrases/p", true);
  expect(tuneStep()).toBe(20);
  show(line({ rows: [["a", "b", "c", "d", "e", "f"]] }));
  leaveWithTune("/food", "/phrases/p", true);
  expect(tuneStep()).toBe(10);
  leaveWithTune("/phrases/p", "/food", false);
  expect(tuneStep()).toBe(0);
});

test("the words of a row fly to the phrase that it opens, and Back brings them home", async () => {
  await setMotion("no-preference");
  holdTransitions();
  mountScreens("/topics/t", ["/topics/t", "/phrases/p"]);

  for (const path of ["/phrases/p", "/topics/t"]) {
    await page.getByRole("link", { name: path }).click();
    await expect.element(page.getByRole("heading", { name: path })).toBeInTheDocument();
    await expect
      .poll(() => flying().filter((name) => name.startsWith("tune-")))
      .toEqual(["tune-stroke-0", "tune-stroke-1", "tune-word-0", "tune-word-1"]);
    for (const animation of document.getAnimations()) animation.finish();
    await expect.poll(flying).toEqual([]);
  }
});

test("a tap that overtakes the last one leaves no part of it behind", async () => {
  await setMotion("no-preference");
  holdTransitions();
  const { router } = mountScreens("/topics/t", ["/topics/t", "/phrases/p", "/settings/help"]);
  await expect.element(page.getByRole("heading", { name: "/topics/t" })).toBeInTheDocument();

  router.history.push("/phrases/p");
  await expect.poll(() => flying().filter((name) => name.startsWith("tune-"))).toHaveLength(4);
  router.history.push("/settings/help");

  await expect.element(page.getByRole("heading", { name: "/settings/help" })).toBeInTheDocument();
  expect(travelling()).toEqual([]);
  expect(flying().filter((name) => name.startsWith("tune-"))).toEqual([]);
});

test("a touch ends the change at once, so the tap reaches the button under the finger", async () => {
  await setMotion("no-preference");
  holdTransitions();
  mountScreens("/topics/t", ["/topics/t", "/phrases/p"]);
  await page.getByRole("link", { name: "/phrases/p" }).click();
  await expect.poll(flying).not.toEqual([]);
  const back = page.getByRole("link", { name: "/topics/t" }).element();
  const { left, top, width, height } = back.getBoundingClientRect();
  const underFinger = () => document.elementFromPoint(left + width / 2, top + height / 2);
  expect(underFinger()).not.toBe(back);

  document.documentElement.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));

  expect(underFinger()).toBe(back);
});

test("a touch before the first frame of a change leaves no error behind", async () => {
  await setMotion("no-preference");
  mountScreens("/topics/t", ["/topics/t", "/phrases/p"]);
  const errors: unknown[] = [];
  const note = (event: PromiseRejectionEvent) => {
    event.preventDefault();
    errors.push(event.reason);
  };
  window.addEventListener("unhandledrejection", note);
  const change = document.startViewTransition(() => {});
  document.documentElement.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  await change.finished;
  await new Promise((resolve) => requestAnimationFrame(resolve));
  await new Promise((resolve) => requestAnimationFrame(resolve));
  window.removeEventListener("unhandledrejection", note);
  expect(errors).toEqual([]);
});

/** Stops every view transition on its first frame until the test finishes it. */
function holdTransitions(): void {
  const style = document.createElement("style");
  style.textContent = `::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) {
    animation-play-state: paused !important;
  }`;
  document.head.append(style);
  screens.push(style);
}

function mountScreens(initialPath: string, paths: readonly string[]): MountedRoutes {
  const routes = mountRoutes({
    initialPath,
    routes: paths.map((path) => ({
      path,
      component: () => <Screen path={path} others={paths.filter((other) => other !== path)} />,
    })),
  });
  mounted.push(routes);
  const { router } = routes;
  const change = createScreenChange(window);
  router.update({ ...router.options, ...(change && { defaultViewTransition: change }) });
  router.subscribe("onRendered", landScreen);
  return routes;
}

interface ScreenProps {
  path: string;
  others: readonly string[];
}

function Screen({ path, others }: ScreenProps) {
  return (
    <main>
      <h1>{path}</h1>
      {path !== "/settings/help" && (
        <ToneSyllables
          size={path === "/phrases/p" ? "phrase" : "list"}
          tune="phrases/p"
          syllables={[
            { soundSpelling: "mai", tone: "falling", joinsNext: false },
            { soundSpelling: "pet", tone: "low", joinsNext: false },
          ]}
        />
      )}
      {others.map((other) => (
        <Link key={other} to={other}>
          {other}
        </Link>
      ))}
    </main>
  );
}

interface LineShape {
  rows: readonly (readonly string[])[];
  ring?: boolean;
}

/** The markup of a line, whose rows stand under each other. */
function line({ rows, ring = false }: LineShape): string {
  return `<div data-tune="phrases/p">${ring ? '<i data-slot="ring">o</i>' : ""}${rows
    .map((row) => `<div style="display: flex">${row.map(syllable).join("")}</div>`)
    .join("")}</div>`;
}

function syllable(word: string): string {
  return `<span data-tone="mid"><span data-slot="tone-syllable-text">${word}</span><svg data-slot="tone-stroke" width="9" height="9"></svg></span>`;
}

/** Replaces the screen. */
function show(...markup: readonly string[]): void {
  for (const screen of screens.splice(0)) screen.remove();
  const screen = document.createElement("main");
  screen.innerHTML = markup.join("");
  document.body.append(screen);
  screens.push(screen);
}

function travelling(): string[] {
  return [...document.querySelectorAll<HTMLElement>("[data-tune-part]")]
    .map((part) => part.style.getPropertyValue("--tune"))
    .toSorted();
}

/** How much later each syllable leaves than the one before it, in ms. */
function tuneStep(): number {
  return Number.parseFloat(document.documentElement.style.getPropertyValue("--tune-step"));
}

/** The parts that a running view transition moves. */
function flying(): string[] {
  const names = document.getAnimations().flatMap(({ effect }) => {
    const pseudo = effect instanceof KeyframeEffect ? effect.pseudoElement : null;
    return /^::view-transition-group\((.+)\)$/.exec(pseudo ?? "")?.[1] ?? [];
  });
  return [...new Set(names)].toSorted();
}

async function setMotion(value: "reduce" | "no-preference") {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value }],
  });
}
