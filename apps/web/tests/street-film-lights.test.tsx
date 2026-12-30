import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { boxOf, changeSize, type Box } from "./screen-checks.ts";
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
  [360, 640],
  [820, 1180],
  [844, 390],
  [1280, 720],
  [2560, 1300],
] as const)(
  "in a window of %i by %i the phrase of every light fits its place",
  async ([width, height]) => {
    await page.viewport(width, height);
    const { landing } = await mountFilm();
    await goTo("lights", landing);
    const faults: string[] = [];
    for (const light of landing.querySelectorAll<HTMLElement>(".bulb")) {
      light.click();
      const card = landing.querySelector(".topic-card:not(.is-out)");
      const name = card?.querySelector(".topic-name")?.textContent;
      const boxes = (part: string) => [...(card?.querySelectorAll(part) ?? [])].map(boxOf);
      for (const part of [".topic-name", ".to-topic", ".english", ".tone-sound", ".word-meaning"]) {
        expect(boxes(part).length).toBeGreaterThan(0);
        for (const { left, top, width: wide, height: high } of boxes(part))
          if (left < 8 || left + wide > width - 8 || top + high > height)
            faults.push(`${name}: ${part} leaves the window`);
      }
      const meanings = boxes(".word-meaning");
      for (const [index, { left, width: wide }] of meanings.entries())
        if (left + wide > (meanings[index + 1]?.left ?? width))
          faults.push(`${name}: a meaning lies on the next one`);
      const picture = boxes(".topic-picture")[0];
      const words = [".topic-name", ".to-topic", ".english"].flatMap(boxes);
      if (picture !== undefined && words.some((box) => meets(box, picture)))
        faults.push(`${name}: words on the picture`);
      const phrase = [".disc", ".tone-sound"].flatMap(boxes);
      const about = [".topic-name", ".to-topic"].flatMap(boxes);
      if (about.some((box) => phrase.some((other) => meets(withRoom(box, 8), other))))
        faults.push(`${name}: the name on the phrase`);
    }
    expect(faults.join("; ")).toBe("");
  },
);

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

test("in both voices the meanings of a line keep apart", async () => {
  await page.viewport(360, 640);
  const { landing } = await mountFilm();
  const changeVoice = () => landing.querySelector<HTMLElement>(".change-word")?.click();
  for (const word of ["kráp", "ká"]) {
    await expect.poll(() => landing.querySelector("#street-glass")?.textContent).toContain(word);
    for (const light of landing.querySelectorAll<HTMLElement>(".bulb")) {
      light.click();
      for (const line of landing.querySelectorAll(
        ".topic-card:not(.is-out) .tone-line, .stop .say",
      ))
        expect(leastGap([...line.querySelectorAll(".word-meaning")])).toBeGreaterThan(4);
    }
    changeVoice();
  }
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
  const link = () => landing.querySelector(".topic-card:not(.is-out) .to-topic")?.textContent;
  expect(link()).toBe("See all 23 free phrases");
  await userEvent.keyboard("{PageDown}");
  await expect.poll(shown).toBe("At a hotel");
  await expect.poll(title).toEqual(["Buses, hotels and rainy days"]);
  expect(link()).toBe("See all 23 phrases");
  landing.querySelectorAll<HTMLElement>(".bulb")[9]?.click();
  await expect.poll(shown).toBe("The weather");
  await userEvent.keyboard("{PageDown}");
  await expect.poll(shown).toBe("Plans with friends");
  await expect.poll(title).toEqual(["Friends, beach days and birthdays"]);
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

test("in a small window no lamp hangs over the logo while Bee talks at the door", async () => {
  await page.viewport(1024, 700);
  const { landing } = await mountFilm();
  await goTo("door", landing);
  const logo = document.querySelector("#street-bar .logo");
  if (logo === null) throw new Error("The bar has no logo.");
  const seen = [...landing.querySelectorAll("g.light")].map(boxOf).filter(({ width }) => width > 0);
  expect(seen.length).toBeGreaterThan(0);
  expect(seen.filter((lamp) => meets(lamp, boxOf(logo)))).toEqual([]);
});

test.for([
  [1024, 700],
  [1440, 900],
] as const)(
  "in a window of %i by %i each light has its Topic's name, clear of the other words",
  async ([width, height]) => {
    await page.viewport(width, height);
    const { landing } = await mountFilm();
    await goTo("lights", landing);
    const others = "#street-lights :is(h2, .row, #street-see-all), #street-bar :is(a, button)";
    const words = [...document.querySelectorAll(others)].filter(isInPicture).map(boxOf);
    expect(words.length).toBeGreaterThan(3);
    for (const light of landing.querySelectorAll<HTMLElement>(".bulb")) {
      light.click();
      const isFree = light.classList.contains("is-free");
      const name = landing.querySelector(
        isFree ? ".free-mark.is-named" : ".lamp-name:not(.is-out)",
      );
      const topic = landing.querySelector(".topic-card:not(.is-out) .topic-name")?.textContent;
      expect(name?.textContent).toBe(isFree ? `Free: ${topic}` : topic);
      const own = name && boxOf(name.querySelector(".free-name") ?? name);
      if (!own) throw new Error("The light has no name.");
      expect(words.filter((other) => meets(own, other))).toEqual([]);
      expect(own.left).toBeGreaterThanOrEqual(0);
      expect(own.left + own.width).toBeLessThanOrEqual(width);
    }
  },
);

test("on a phone the card of a Topic with a price says so beside its picture", async () => {
  await page.viewport(360, 640);
  const { landing } = await mountFilm();
  await goTo("lights", landing);
  await userEvent.keyboard("{PageDown}");
  const part = (name: string) => landing.querySelector(`.topic-card:not(.is-out) ${name}`);
  await expect.poll(() => part(".topic-access")?.textContent).toBe("Free for 7 days");
  const [access, link, picture] = [".topic-access", ".to-topic", ".topic-picture"].map((name) => {
    const element = part(name);
    if (element === null) throw new Error(`The card has no ${name}.`);
    return boxOf(element);
  });
  if (!access || !link || !picture) throw new Error("The card is not whole.");
  expect(meets(access, link) || meets(access, picture)).toBe(false);
});

function leastGap(texts: readonly Element[]): number {
  const boxes = texts.map((text) => {
    const words = document.createRange();
    words.selectNodeContents(text);
    return words.getBoundingClientRect();
  });
  const gaps = boxes
    .slice(1)
    .map((box, at) => ({ box, before: boxes[at] }))
    .filter(({ box, before }) => before !== undefined && box.top < before.bottom)
    .map(({ box, before }) => box.left - (before?.right ?? 0));
  return Math.min(99, ...gaps);
}

function withRoom(box: Box, room: number): Box {
  const { left, top, width, height } = box;
  return {
    ...box,
    left: left - room,
    top: top - room,
    width: width + 2 * room,
    height: height + 2 * room,
  };
}

function shownTopic(): string | undefined {
  return document.querySelector(".topic-card:not(.is-out) .topic-name")?.textContent;
}

function lightAt(at: number) {
  return page.elementLocator(document.querySelector(`.bulb[data-at="${at}"]`) ?? document.body);
}
