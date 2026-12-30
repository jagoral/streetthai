import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { timesOf, type ShownLine } from "../src/features/landing/street/film/said-lines.ts";
import { createTalk } from "../src/features/landing/street/film/talk.ts";
import { createWardrobe } from "../src/features/landing/street/film/wardrobe.ts";
import { mountLanding, street } from "./landing-harness.tsx";
import { boxOf, changeSize, type PageSize } from "./screen-checks.ts";
import {
  useStreetPage,
  parts,
  mountFilm,
  writtenOf,
  goTo,
  jumpTo,
  push,
  inScene,
  scenesInPicture,
  isInPicture,
  hits,
  strengthOf,
} from "./street-film-harness.tsx";

useStreetPage();

const windows: readonly PageSize[] = [
  [390, 844],
  [390, 664],
  [844, 390],
  [1440, 900],
];

test.for(windows)("in a window of %i by %i the film takes over without a jump", async (size) => {
  await page.viewport(...size);
  const { before, after } = await mountFilm();
  expect(Object.keys(before.boxes)).toHaveLength(parts.length);
  for (const [part, box] of Object.entries(before.boxes))
    for (const side of ["left", "top", "width", "height"] as const) {
      const moved = Math.abs((after.boxes[part]?.[side] ?? Number.NaN) - box[side]);
      expect(moved, `${part} ${side}`).toBeLessThan(1);
    }
});

test("the film gives the page back as it was, also when it starts in the middle", async () => {
  const marksBefore = document.documentElement.getAttributeNames();
  const { film, before, landing } = await mountFilm();
  film.goTo("near");
  film.end();
  expect(writtenOf(landing)).toBe(before.html);
  expect(document.adoptedStyleSheets).toHaveLength(0);
  expect(document.documentElement.getAttributeNames()).toEqual(marksBefore);
});

test("the keys go from scene to scene, and every button of a scene can be hit with a finger", async () => {
  const { landing } = await mountFilm();
  const small = new Set<string>();
  for (const scene of [
    "glass",
    "app",
    "stall",
    "ride",
    "driver",
    "tone",
    "door",
    "lights",
    "end",
  ]) {
    await goTo(scene, landing);
    for (const button of landing.querySelectorAll("a, button, .handle"))
      if (isInPicture(button) && reachOf(button) < (button.matches(closeTogether) ? 24 : 44))
        small.add(button.getAttribute("aria-label") ?? button.textContent);
  }
  expect([...small]).toEqual([]);
});

test("a tap says the line of its scene, and the polite word says it with the other voice", async () => {
  const { landing, audio } = await mountFilm();
  const { order, percent, stop, near } = street?.lines ?? {};
  await jumpTo("app", landing);
  await inScene("app").getByRole("button", { name: "Hear “Less sweet, please.”" }).click();
  await page.getByRole("button", { name: "Turn off sound" }).click();
  await jumpTo("stall", landing);
  await inScene("stall").getByRole("button", { name: /^Hear/ }).click();
  await jumpTo("ride", landing);
  await inScene("ride").getByRole("button", { name: /^Hear/ }).click();
  await jumpTo("far", landing);
  await inScene("tone").getByRole("button", { name: "Hear glâi, near" }).click();
  expect(audio.started).toEqual([order, percent, stop, near].map((line) => line?.said.clip.url));
  await expect.poll(() => wordInPicture(landing)).toBe("glâi");
  window.scrollTo({ top: 0, behavior: "instant" });
  await inScene("glass").getByRole("button", { name: "Say the polite word for women" }).click();
  expect(audio.started.at(-1)).toBe(order?.other?.clip.url);
});

test("one push of the wheel leads one scene on, and one push back leads back", async () => {
  await page.viewport(1440, 900);
  const { landing } = await mountFilm();
  push(landing, 100);
  await expect.poll(() => scenesInPicture(landing)).toEqual(["street-app"]);
  expect(window.scrollY).toBe(900);
  push(landing, -100);
  await expect.poll(() => scenesInPicture(landing)).toEqual(["street-glass"]);
  expect(window.scrollY).toBe(0);
});

test("the dot moves only with a voice, and after the first tap each scene says its line", async () => {
  const { landing, audio } = await mountFilm();
  const { percent, stop } = street?.lines ?? {};
  const line = landing.querySelector("#street-glass .tone-line");
  const isMoving = () => line?.classList.contains("is-riding");
  await inScene("glass").getByRole("button", { name: /^Hear/ }).click();
  expect(audio.started).toHaveLength(1);
  expect(isMoving()).toBe(false);
  audio.setClipTime({ position: 0.2, length: 1 });
  await expect.poll(isMoving).toBe(true);
  audio.finish();
  await expect.poll(isMoving).toBe(false);
  await jumpTo("stall", landing);
  await expect.poll(() => audio.started.at(-1)).toBe(percent?.said.clip.url);
  await page.getByRole("button", { name: "Turn off sound" }).click();
  await expect.poll(() => landing.querySelector(".sounds-now")).toBeNull();
  await jumpTo("ride", landing);
  await page.getByRole("button", { name: "Turn on sound" }).click();
  await expect.poll(() => audio.started.at(-1)).toBe(stop?.said.clip.url);
});

test("a scene that comes says its line only while the sound is on, and only once", async () => {
  const landing = await mountWithoutFilm();
  const waits: (() => void)[] = [];
  const said: (string | undefined)[] = [];
  const talk = createTalk({
    page: landing,
    wardrobe: createWardrobe(),
    voice: {
      said: undefined,
      say: async ({ dataset }) => {
        said.push(dataset["line"]);
        return "heard";
      },
      stop: () => {},
    },
    onSound: () => {},
    onTrouble: () => {},
    later: (run) => {
      waits.push(run);
      return setTimeout(() => {}, 0);
    },
  });
  const comes = (scene: "stall" | "ride" | "driver") => {
    talk.leave();
    talk.arrive(scene);
    for (const run of waits.splice(0)) run();
  };
  comes("stall");
  expect(said).toEqual([]);
  talk.turnSound(true);
  comes("ride");
  comes("stall");
  comes("ride");
  talk.turnSound(false);
  comes("driver");
  expect(said).toEqual(["percent", "stop"]);
});

test("whoever comes back with the sound on hears the next scene, not the one they left", async () => {
  const landing = await mountWithoutFilm();
  const waits: (() => void)[] = [];
  const said: (string | undefined)[] = [];
  const talk = createTalk({
    page: landing,
    wardrobe: createWardrobe(),
    voice: {
      said: undefined,
      say: async ({ dataset }) => {
        said.push(dataset["line"]);
        return "heard";
      },
      stop: () => {},
    },
    isSoundOn: true,
    onSound: () => {},
    onTrouble: () => {},
    later: (run) => {
      waits.push(run);
      return setTimeout(() => {}, 0);
    },
  });
  for (const scene of ["ride", "driver"] as const) {
    talk.arrive(scene);
    for (const run of waits.splice(0)) run();
    talk.leave();
  }
  expect(said).toEqual(["ahead"]);
});

test("a tap that comes just after a scene began to speak does not stop it", async () => {
  const landing = await mountWithoutFilm();
  const line = landing.querySelector<HTMLElement>("#street-stall .tone-line");
  if (line === null) throw new Error("the stall lacks its line");
  const waits: (() => void)[] = [];
  let [said, stops] = [0, 0];
  const talk = createTalk({
    page: landing,
    wardrobe: createWardrobe(),
    voice: {
      get said() {
        return said === 0 ? undefined : { line, shown: shownOrder(), act: undefined };
      },
      say: async () => {
        said += 1;
        return new Promise(() => {});
      },
      stop: () => {
        stops += 1;
      },
    },
    onSound: () => {},
    onTrouble: () => {},
    later: (run) => {
      waits.push(run);
      return setTimeout(() => {}, 0);
    },
  });
  talk.turnSound(true);
  talk.arrive("stall");
  waits.shift()?.();
  talk.press(line);
  expect([said, stops]).toEqual([1, 0]);
  waits.shift()?.();
  talk.press(line);
  expect([said, stops]).toEqual([1, 1]);
});

test("whoever turns the phone stays in the same scene", async () => {
  const { landing } = await mountFilm();
  await jumpTo("end", landing);
  await changeSize(844, 390);
  await expect.poll(() => scenesInPicture(landing)).toEqual(["street-end"]);
  expect(window.scrollY).toBe(9 * 390);
});

test("a clip that does not load says so, and the next one takes the words away", async () => {
  const { audio } = await mountFilm();
  const hear = inScene("glass").getByRole("button", { name: /^Hear/ });
  await hear.click();
  audio.fail(new Error("no network"));
  await expect.element(page.getByText(/didn't play/)).toBeVisible();
  await hear.click();
  await expect.element(page.getByText(/didn't play/)).not.toBeInTheDocument();
});

test("a clip that fails when its scene is left already says nothing about it", async () => {
  const { landing, audio } = await mountFilm();
  await inScene("glass").getByRole("button", { name: /^Hear/ }).click();
  document.documentElement.style.scrollSnapType = "none";
  window.scrollTo({ top: 0.2 * window.innerHeight, behavior: "instant" });
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  expect(landing.querySelector("#street-glass .sounds-now")).not.toBeNull();
  audio.fail(new Error("no network"));
  await expect.poll(() => landing.querySelector(".sounds-now")).toBeNull();
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(document.body.textContent).not.toContain("didn't play");
  document.documentElement.style.scrollSnapType = "";
});

test("whoever pulls the ball down turns far into near", async () => {
  const { landing } = await mountFilm();
  await jumpTo("far", landing);
  expect(wordInPicture(landing)).toBe("glai");
  const [stage = landing, ball = landing] = landing.querySelectorAll("#street-stage, .handle");
  const { left, bottom } = boxOf(ball);
  await userEvent.dragAndDrop(ball, stage, { targetPosition: { x: left, y: bottom + 120 } });
  await expect.poll(() => wordInPicture(landing)).toBe("glâi");
});

test("no words of a scene stay in the picture after somebody left it", async () => {
  await page.viewport(1440, 900);
  const { landing } = await mountFilm();
  for (const scene of ["app", "stall", "ride", "driver"] as const) {
    await jumpTo(scene, landing);
    const others = [...landing.querySelectorAll(`.scene:not(#street-${scene})`)];
    expect(others.map(strengthOf).filter((one) => one > 0)).toEqual([]);
  }
});

test("a button that left the picture gives the focus back, so that Space leads on", async () => {
  const { landing, audio } = await mountFilm();
  await jumpTo("stall", landing);
  landing.querySelector<HTMLElement>("#street-stall .say-it")?.focus();
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  await userEvent.keyboard("{PageDown}");
  await expect.poll(() => scenesInPicture(landing)).toEqual(["street-ride"]);
  expect(document.activeElement?.id).toBe("street-ride");
  await userEvent.keyboard("{Space}");
  await expect.poll(() => scenesInPicture(landing)).toEqual(["street-driver"]);
  expect(audio.started).toHaveLength(0);
});

test("whoever comes back up from the list finds the last scene drawn", async () => {
  const { landing } = await mountFilm();
  await jumpTo("end", landing);
  const night = [...landing.querySelectorAll<HTMLElement>('[data-thing^="night"]')];
  const drawn = () => night.some((holder) => !holder.hidden);
  await expect.poll(drawn).toBe(true);
  window.scrollBy({ top: 3 * window.innerHeight, behavior: "instant" });
  await expect.poll(() => scenesInPicture(landing)).toEqual([]);
  expect(drawn()).toBe(true);
});

test("a quick second tap on Play does not stop the line that just began", async () => {
  const { landing, audio } = await mountFilm();
  await jumpTo("ride", landing);
  const play = landing.querySelector<HTMLElement>("#street-road");
  play?.click();
  play?.click();
  await expect.poll(() => audio.started).toHaveLength(1);
  expect(landing.querySelector(".sounds-now")?.id).toBe("street-road");
});

test("the Tab key brings the scene of a button into the picture", async () => {
  const { landing } = await mountFilm();
  await userEvent.keyboard("{Tab}");
  const swap = landing.querySelector<HTMLElement>("#street-swap");
  swap?.focus();
  await expect.poll(() => scenesInPicture(landing)).toEqual(["street-door"]);
  expect(document.activeElement).toBe(swap);
});

async function mountWithoutFilm(): Promise<HTMLElement> {
  mountLanding();
  await expect.poll(landingHere, { interval: 16 }).not.toBeNull();
  return landingHere() ?? document.body;
}

function landingHere(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-slot="landing"]');
}

function shownOrder(): ShownLine {
  if (street === undefined) throw new Error("the library lacks a line of the street");
  return { id: "order", said: street.lines.order.said, times: timesOf(street.lines.order.said) };
}

const closeTogether = ".bulb, .over-picture";

function wordInPicture(landing: HTMLElement): string | undefined {
  const words = [...landing.querySelectorAll(":is(.far-word, .near-word)")];
  const shown = words.filter((word) => word.checkVisibility({ visibilityProperty: true }));
  return shown.map((word) => word.textContent).join(" and ");
}

function reachOf(button: Element): number {
  const { left, top, width, height } = boxOf(button);
  const [x, y] = [left + width / 2, top + height / 2];
  const steps = Array.from({ length: 23 }, (_, step) => step);
  const along = (at: (step: number) => readonly [number, number]) =>
    steps.findLast((step) => steps.slice(0, step + 1).every((one) => hits(button, ...at(one)))) ??
    0;
  const high = along((step) => [x, y - step]) + 1 + along((step) => [x, y + step]);
  const wide = along((step) => [x - step, y]) + 1 + along((step) => [x + step, y]);
  return Math.min(high, wide);
}
