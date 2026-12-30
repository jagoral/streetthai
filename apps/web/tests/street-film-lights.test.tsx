import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { stopOfLight, type LightStop } from "../src/features/landing/street/film/light-stops.ts";
import { boxOf, changeSize } from "./screen-checks.ts";
import {
  meets,
  useStreetPage,
  mountFilm,
  goTo,
  scenesInPicture,
  isInPicture,
  strengthOf,
} from "./street-film-harness.tsx";

useStreetPage();

test("whoever turns the phone at the lights keeps the chosen Topic", async () => {
  await page.viewport(393, 745);
  const { landing } = await mountFilm();
  await goTo("lights", landing);
  await userEvent.keyboard("{PageDown}");
  const shown = () => landing.querySelector(".topic-card:not(.is-out) .topic-name")?.textContent;
  await expect.poll(shown).toBe("At a hotel");
  landing.querySelectorAll<HTMLElement>(".bulb")[9]?.click();
  await expect.poll(shown).toBe("The weather");
  await changeSize(844, 390);
  await expect.poll(() => scenesInPicture(landing)).toContain("street-topic");
  expect(shown()).toBe("The weather");
  await changeSize(393, 745);
  const roof = () => landing.querySelectorAll<HTMLElement>(".stop")[9]?.offsetTop;
  await expect.poll(() => Math.abs(window.scrollY - (roof() ?? 0))).toBeLessThan(1);
  expect(shown()).toBe("The weather");
});

test("whoever turns the phone in the list still sees the row they were reading", async () => {
  await page.viewport(393, 745);
  const { landing } = await mountFilm();
  await goTo("lights", landing);
  landing.querySelector<HTMLElement>("#street-see-all")?.click();
  const rows = [...landing.querySelectorAll<HTMLElement>(".topic-row")];
  const row = rows[14];
  if (row === undefined) throw new Error("The list is too short.");
  const lines = () => landing.querySelectorAll(".topic-row .tone-line").length;
  await expect.poll(lines).toBe(rows.length);
  window.scrollTo({
    top: window.scrollY + boxOf(row).top - 90,
    behavior: "instant",
  });
  await new Promise((resolve) => setTimeout(resolve, 200));
  await changeSize(844, 390);
  await expect.poll(() => boxOf(row).top).toBeLessThan(200);
  expect(boxOf(row).top).toBeGreaterThan(0);
});

test.for([
  [393, 745],
  [1440, 900],
] as const)(
  "in a window of %i by %i the link under the lights leads to the list and stays there",
  async ([width, height]) => {
    await page.viewport(width, height);
    const { landing } = await mountFilm();
    await goTo("lights", landing);
    landing.querySelector<HTMLElement>("#street-see-all")?.click();
    expect(window.location.hash).toBe("");
    expect(document.activeElement?.id).toBe("all-topics");
    const top = () => landing.querySelector("#all-topics")?.getBoundingClientRect().top;
    await expect.poll(top).toBeLessThan(height / 2);
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    expect(top()).toBeGreaterThan(60);
    expect(top()).toBeLessThan(height / 2);
  },
);

test("a light says its phrase, and the next one ends it", async () => {
  await page.viewport(1440, 900);
  const { landing, audio } = await mountFilm();
  await goTo("lights", landing);
  const lights = [...landing.querySelectorAll<HTMLElement>(".bulb")];
  lights[14]?.click();
  expect(audio.started).toHaveLength(1);
  audio.setClipTime({ position: 0.2, length: 1 });
  const line = () => landing.querySelector(".topic-card:not(.is-out) .tone-line");
  await expect.poll(() => line()?.classList.contains("is-riding")).toBe(true);
  expect(line()?.getAttribute("data-line")).toBe("topic-hotel");
  lights[5]?.click();
  expect(audio.started).toHaveLength(2);
  expect(line()?.getAttribute("data-line")).toBe("topic-street-food");
  expect(landing.querySelectorAll(".topic-card.is-out .is-riding")).toHaveLength(0);
  const shining = [...landing.querySelectorAll('[data-id="street-night-light-6"].is-chosen')];
  expect(shining.length).toBeGreaterThan(0);
  expect(landing.querySelectorAll('[data-id="street-night-light-15"].is-chosen')).toHaveLength(0);
});

test.for([
  [360, 640],
  [393, 745],
  [430, 830],
  [820, 1180],
] as const)(
  "in a window of %i by %i the moon stands clear of the title and of Start",
  async ([width, height]) => {
    await page.viewport(width, height);
    const { landing } = await mountFilm();
    await goTo("lights", landing);
    await userEvent.keyboard("{PageDown}");
    await userEvent.keyboard("{PageDown}");
    const shown = () => landing.querySelector(".topic-card:not(.is-out) .topic-name")?.textContent;
    await expect.poll(shown).toBe("Plans with friends");
    const stop = landing.querySelectorAll<HTMLElement>(".stop")[10];
    await expect.poll(() => Math.abs(window.scrollY - (stop?.offsetTop ?? 0))).toBeLessThan(1);
    const title = landing.querySelector("#street-lights h2");
    if (title === null) throw new Error("The lights have no title.");
    const words = document.createRange();
    words.selectNodeContents(title);
    const rows = [...words.getClientRects()];
    expect(rows.length).toBeGreaterThan(1);
    const moons = [...landing.querySelectorAll('[data-id="street-night-moon"] path')]
      .filter((moon) => Number(getComputedStyle(moon.closest(".plate") ?? moon).opacity) > 0.5)
      .map((moon) => moon.getBoundingClientRect())
      .filter((moon) => moon.width > 0);
    expect(moons.length).toBeGreaterThan(0);
    for (const { left, right, bottom } of moons) {
      expect(right).toBeLessThan(width);
      for (const row of rows) expect(row.right < left || row.top > bottom).toBe(true);
    }
  },
);

test("on the narrowest phone the name in the bar stays clear of the sound button", async () => {
  await page.viewport(320, 568);
  const { landing } = await mountFilm();
  landing.querySelector<HTMLElement>("#street-glass .say-it")?.click();
  const sound = () => landing.querySelector("#street-bar .sound");
  const name = landing.querySelector("#street-bar .logo");
  await expect.poll(() => sound()?.getBoundingClientRect().width).toBeGreaterThan(40);
  const nameEnds = name?.getBoundingClientRect().right ?? Number.POSITIVE_INFINITY;
  expect(sound()?.getBoundingClientRect().left).toBeGreaterThan(nameEnds + 4);
});

test("a light that comes to lie under a resting mouse waits until the mouse moves", async () => {
  await page.viewport(393, 745);
  const before = await mountFilm();
  await goTo("lights", before.landing);
  await userEvent.hover(lightAt(3));
  await expect.poll(shownTopic).toBe("Everyday reactions");

  window.scrollTo({ top: 0, behavior: "instant" });
  const { landing } = await mountFilm();
  await goTo("lights", landing);
  await expect.poll(() => lightAt(3).element().matches(":hover")).toBe(true);
  expect(shownTopic()).toBe("First words");
  await userEvent.hover(lightAt(4));
  await expect.poll(shownTopic).toBe("About me");
});

test("a light on the way of the mouse to Play keeps the chosen Topic", async () => {
  await page.viewport(1440, 900);
  const { landing } = await mountFilm();
  await goTo("lights", landing);
  const light = landing.querySelectorAll(".bulb")[1];
  const mouse = (what: "pointermove" | "pointerout") =>
    light?.dispatchEvent(new PointerEvent(what, { bubbles: true, pointerType: "mouse" }));
  mouse("pointermove");
  mouse("pointerout");
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(shownTopic()).toBe("First words");
  mouse("pointermove");
  await expect.poll(shownTopic).toBe("Getting to know people");
});

test("no word slides through the logo on the way from the last scene to the list", async () => {
  const { landing } = await mountFilm();
  await goTo("end", landing);
  const bar = document.querySelector("#street-bar");
  if (bar === null) throw new Error("The page has no bar.");
  expect(getComputedStyle(bar).backgroundColor).toBe("rgb(17, 45, 78)");
});

test("on a phone each stop of the lights shows a Topic of its own", async () => {
  await page.viewport(393, 745);
  const { landing } = await mountFilm();
  await goTo("lights", landing);
  const shown = () => landing.querySelector(".topic-card:not(.is-out) .topic-name")?.textContent;
  expect(shown()).toBe("First words");
  const title = () =>
    [...landing.querySelectorAll("#street-lights :is(h2, .title)")]
      .filter((one) => strengthOf(one) > 0.99)
      .map((one) => one.textContent);
  expect(title()).toEqual(["24 topics. Three are free."]);
  const hint = () =>
    [...landing.querySelectorAll("#street-lights .light-hint")]
      .filter((one) => strengthOf(one) > 0.99)
      .map((one) => one.textContent);
  const hintOf = (stop: LightStop) => {
    const own = [...landing.querySelectorAll(".bulb").keys()].filter(
      (at) => stopOfLight(at) === stop,
    );
    return `Topics ${(own[0] ?? 0) + 1} to ${(own.at(-1) ?? 0) + 1}. Tap a light to hear a phrase.`;
  };
  const link = () => landing.querySelector(".topic-card:not(.is-out) .to-topic")?.textContent;
  expect(link()).toBe("See all 23 free phrases");
  await userEvent.keyboard("{PageDown}");
  await expect.poll(shown).toBe("At a hotel");
  await expect.poll(title).toEqual(["Buses, hotels and rainy days"]);
  await expect.poll(hint).toEqual([hintOf("roof")]);
  expect(link()).toBe("See all 23 phrases");
  landing.querySelectorAll<HTMLElement>(".bulb")[9]?.click();
  await expect.poll(shown).toBe("The weather");
  await userEvent.keyboard("{PageDown}");
  await expect.poll(shown).toBe("Plans with friends");
  await expect.poll(title).toEqual(["Friends, beach days and birthdays"]);
  await expect.poll(hint).toEqual([hintOf("last-light")]);
  await userEvent.keyboard("{PageUp}");
  await expect.poll(shown).toBe("The weather");
});

test.for([
  [393, 745],
  [1440, 900],
] as const)(
  "in a window of %i by %i a beam leads from the chosen light to its phrase",
  async ([width, height]) => {
    await page.viewport(width, height);
    const { landing } = await mountFilm();
    await goTo("lights", landing);
    const beam = landing.querySelector<HTMLElement>("#street-beam");
    const lights = [...landing.querySelectorAll<HTMLElement>(".bulb")];
    const stops = width < 760 ? [4, 7, 14, 7, 20, 16] : [4, 23];
    for (const [index, at] of stops.entries()) {
      const light = lights[at];
      if (width < 760 && index > 0 && index % 2 === 0) await userEvent.keyboard("{PageDown}");
      await expect.poll(() => light !== undefined && isInPicture(light)).toBe(true);
      light?.click();
      if (beam === null || light === undefined) throw new Error("The light has no beam.");
      const corners = beam.style.clipPath.match(/-?[\d.]+/g)?.map(Number) ?? [];
      const { left, top, width: wide } = boxOf(beam);
      const zoom = wide / beam.offsetWidth;
      const own = boxOf(light);
      const [first = 0, last = 0] = [corners[0], corners[12]];
      const from = left + ((first + last) / 2) * zoom;
      expect(Math.abs(from - (own.left + own.width / 2))).toBeLessThan(2);
      expect(Math.abs(top - (own.top + own.height / 2))).toBeLessThan(2);
      const pool = landing.querySelector(".pool");
      if (pool === null) throw new Error("The lights have no pool.");
      expect(top + boxOf(beam).height).toBeGreaterThan(boxOf(pool).top + 20);
      const [right = 0, foot = 0] = [corners[14], corners[16]];
      const middle = left + ((right + foot) / 2) * zoom;
      expect(Math.abs(middle - width / 2)).toBeLessThan(0.3 * width);
    }
  },
);

test.for([
  [1024, 700],
  [1024, 768],
] as const)(
  "in a window of %i by %i neither lamp nor wire runs through the logo while Bee talks at the door",
  async ([width, height]) => {
    await page.viewport(width, height);
    const { landing } = await mountFilm();
    await goTo("door", landing);
    const logo = document.querySelector("#street-bar .logo");
    if (logo === null) throw new Error("The bar has no logo.");
    const drawings = [
      ...landing.querySelectorAll('g.light, [data-id="street-night-lights"] > path'),
    ];
    expect(drawings.length).toBeGreaterThan(24);
    const overLogo = () =>
      drawings.filter((one) => strengthOf(one) > 0 && meets(boxOf(one), boxOf(logo))).length;
    await expect.poll(overLogo).toBe(0);
  },
);

test("whoever comes up from the list without having seen the lights finds the string shining", async () => {
  await page.viewport(393, 745);
  const { landing } = await mountFilm();
  const lit = () => landing.querySelectorAll(".bulb.is-lit").length;
  expect(lit()).toBe(0);
  const list = landing.querySelector("#all-topics");
  if (list === null) throw new Error("The page has no list.");
  window.scrollTo({ top: window.scrollY + boxOf(list).top, behavior: "instant" });
  await expect.poll(lit).toBe(24);
});

function shownTopic(): string | undefined {
  return document.querySelector(".topic-card:not(.is-out) .topic-name")?.textContent;
}

function lightAt(at: number) {
  return page.elementLocator(document.querySelector(`.bulb[data-at="${at}"]`) ?? document.body);
}
