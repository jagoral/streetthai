import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { boxOf, type Box } from "./screen-checks.ts";
import { meets, useStreetPage, mountFilm, goTo, isInPicture } from "./street-film-harness.tsx";

useStreetPage();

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
    const seen = (tag: string) => {
      const box = landing.querySelector(`${tag}:not(.is-out)`);
      return box === null || getComputedStyle(box).visibility === "hidden" ? undefined : box;
    };
    expect(seen(".lamp-name")).toBeUndefined();
    expect(landing.querySelector(".free-mark")?.textContent).toBe("3 free topics");
    for (const light of [...landing.querySelectorAll<HTMLElement>(".bulb")].toReversed()) {
      light.click();
      const [name, mark] = [seen(".lamp-name"), seen(".free-mark")];
      const topic = landing.querySelector(".topic-card:not(.is-out) .topic-name")?.textContent;
      expect(name?.textContent).toBe(topic);
      expect(mark !== undefined && light.classList.contains("is-free")).toBe(false);
      if (name === undefined) throw new Error("The light has no name.");
      const own = boxOf(name);
      const around = mark === undefined ? words : [...words, boxOf(mark)];
      expect(around.filter((other) => meets(own, other))).toEqual([]);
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
  await expect.poll(() => part(".topic-access")?.textContent).toBe("7-day free trial");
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
