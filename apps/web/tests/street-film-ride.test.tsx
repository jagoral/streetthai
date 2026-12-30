import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createFaces } from "../src/features/landing/street/film/faces.ts";
import { cutPlates } from "../src/features/landing/street/film/plates.ts";
import { createSprings, swing } from "../src/features/landing/street/film/springs.ts";
import { poseAt } from "../src/features/landing/street/film/tracks.ts";
import { street } from "./landing-harness.tsx";
import { boxOf, changeSize } from "./screen-checks.ts";
import {
  meets,
  useStreetPage,
  mountFilm,
  goTo,
  jumpTo,
  inScene,
  isInPicture,
} from "./street-film-harness.tsx";

useStreetPage();

test("a layer that comes into the picture lies in its place before the scroll moves it", async () => {
  const { landing } = await mountFilm();
  const away = [...landing.querySelectorAll<HTMLElement>("[data-thing][hidden]")];
  const came = () => away.filter(({ hidden }) => !hidden);
  await goTo("app", landing);
  await expect.poll(() => came().length).toBeGreaterThan(0);
  const layers = came().flatMap((holder) => [...holder.querySelectorAll<HTMLElement>(".plate")]);
  const own = layers.map(({ style }) => style.transform);
  expect(own).not.toContain("");
  const moved = () => layers.map((layer) => placeOf(getComputedStyle(layer).transform));
  await expect.poll(moved).toEqual(own.map(placeOf));
});

const rideWindows = [
  [360, 640],
  [393, 745],
  [430, 830],
  [667, 375],
  [700, 700],
  [756, 860],
  [844, 390],
  [1024, 768],
  [1280, 720],
  [1440, 900],
  [2560, 1300],
] as const;

test.for(rideWindows)(
  "in a window of %i by %i the words of the ride stand one under the other, and those of the last scene clear of each other",
  async ([width, height]) => {
    await page.viewport(width, height);
    const { landing } = await mountFilm();
    const atHome = [...landing.querySelectorAll("#street-end .at-home")].map(boxOf);
    expect(atHome).toHaveLength(3);
    for (const [at, line] of atHome.entries())
      expect(atHome.slice(at + 1).filter((other) => meets(line, other))).toEqual([]);
    const spoken = [...landing.querySelectorAll("#street-end .at-home .tone-line")].map(boxOf);
    const cut = spoken.filter(({ left, width: wide }) => left < 16 || left + wide > width - 16);
    expect(cut).toEqual([]);
    await jumpTo("ride", landing);
    const sides = ["#street-ride h2", "#street-road", '[data-thing="road-words"] text'].map(
      (part) => {
        const seen = [...landing.querySelectorAll(part)].map(boxOf).filter((box) => box.width > 0);
        return {
          top: Math.min(...seen.map(({ top }) => top)),
          bottom: Math.max(...seen.map(({ top, height: high }) => top + high)),
        };
      },
    );
    const [title, play, words] = sides;
    expect(play?.top).toBeGreaterThan(title?.bottom ?? Number.NaN);
    expect(words?.top).toBeGreaterThan((play?.bottom ?? Number.NaN) - height / 50);
    expect(words?.top).toBeLessThan(height / 2);
    const ends = ["ground", ...(width < height * 1.05 ? ["near-ground"] : [])].map((ground) => {
      const drawn = [...landing.querySelectorAll(`[data-thing="${ground}"]:not([hidden]) svg`)];
      return Math.max(
        ...drawn.map((svg) =>
          Math.min(rightOf(svg), ...[...svg.querySelectorAll("path")].map(rightOf)),
        ),
      );
    });
    expect(Math.min(...ends)).toBeGreaterThanOrEqual(width);
  },
);

test("a layer that comes and goes stays in its place while it fades", () => {
  const samples = Array.from({ length: 41 }, (_, step) => ({ at: step / 10, time: step / 10 }));
  const inPlace = { x: 300, y: 400, turn: 0, scale: 3 };
  const plates = cutPlates(
    {
      name: "fading",
      markup: "",
      box: { x: 0, y: 0, width: 50, height: 50 },
      placeAt: (time) =>
        time <= 1 || time >= 3 ? undefined : { ...inPlace, opacity: Math.min(time - 1, 3 - time) },
    },
    {
      samples,
      view: { width: 1440, height: 900 },
      act: { scene: 2, first: 0, last: 1 },
      pixelRatio: 1,
    },
  );
  expect(plates).toHaveLength(1);
  for (const { frames, sharpness } of plates)
    for (const step of Array.from({ length: 401 }, (_, index) => index / 100)) {
      const { opacity, x, y, scale } = poseAt(frames, step);
      if (opacity === 0) continue;
      expect([x, y, scale * sharpness], `at ${step}`).toEqual([300, 400, expect.closeTo(3)]);
    }
});

test("whoever says a line opens the mouth with the voice, by day and by night", async () => {
  const { landing, audio } = await mountFilm();
  await inScene("glass").getByRole("button", { name: /^Hear/ }).click();
  audio.finish();
  await page.getByRole("button", { name: "Turn off sound" }).click();
  for (const [scene, id, mouth] of speakers) {
    await goTo(scene, landing);
    const lookOfMouths = () =>
      [...landing.querySelectorAll(mouth)].map((part) =>
        ["d", "transform"].map((name) => part.getAttribute(name)).join(),
      );
    const closed = lookOfMouths();
    expect(closed.length, `${scene} ${id}`).toBeGreaterThan(0);
    const line = landing.querySelector(`#street-${scene} [data-line="${id}"]`);
    const button = line?.closest(".say, .at-home")?.querySelector<HTMLElement>(".say-it");
    button?.click();
    const [start = 0] = street?.lines[id].said.clip.timing?.starts ?? [];
    audio.setClipTime({ position: start + 0.08, length: 2 });
    await expect.poll(lookOfMouths).not.toEqual(closed);
    audio.finish();
    await expect.poll(lookOfMouths).toEqual(closed);
  }
});

test("whoever turned the phone and back finds Play of the ride clear of the title", async () => {
  await page.viewport(393, 745);
  const { landing } = await mountFilm();
  const isPhone = () => landing.classList.contains("is-phone");
  await changeSize(745, 393);
  await expect.poll(isPhone).toBe(false);
  await changeSize(393, 745);
  await expect.poll(isPhone).toBe(true);
  await jumpTo("ride", landing);
  const [title, play] = ["#street-ride h2", "#street-road"].map((part) =>
    landing.querySelector(part),
  );
  if (!title || !play) throw new Error("The ride has no title or no Play.");
  expect(meets(boxOf(title), boxOf(play))).toBe(false);
});

test.for([
  [360, 640],
  [393, 745],
  [430, 830],
  [844, 340],
  [844, 390],
  [932, 430],
] as const)(
  "on a phone of %i by %i the talk at the door fits, whichever answer somebody gives",
  async ([wide, high]) => {
    await page.viewport(wide, high);
    const { landing } = await mountFilm();
    await jumpTo("door", landing);
    const outside = () =>
      [...landing.querySelectorAll("#street-door .answers > .say:not(.is-out) .word-meaning")]
        .filter((word) => {
          const written = document.createRange();
          written.selectNodeContents(word);
          const { left, right, bottom } = written.getBoundingClientRect();
          return left < 12 || right > wide - 12 || bottom > high;
        })
        .map((word) => word.textContent);
    expect(landing.querySelectorAll("#street-door .say:not(.is-out) .for-whom")).toHaveLength(2);
    expect(outside()).toEqual([]);
    landing.querySelector<HTMLElement>("#street-swap")?.click();
    const bee = () =>
      landing.querySelector("li:last-child .answers > .say:not(.is-out) .english")?.textContent;
    await expect.poll(bee).toContain("Come and eat!");
    expect(outside()).toEqual([]);
  },
);

test("the voice ends when somebody leaves the ride", async () => {
  const { landing } = await mountFilm();
  await jumpTo("ride", landing);
  landing.querySelector<HTMLElement>("#street-road")?.click();
  await expect.poll(() => landing.querySelector(".sounds-now")?.id).toBe("street-road");
  await userEvent.keyboard("{PageUp}");
  await expect.poll(() => landing.querySelector(".sounds-now")).toBeNull();
});

test("the polite word of the ride says it with the other voice, on a road with its tone", async () => {
  await page.viewport(393, 745);
  const { landing } = await mountFilm();
  await jumpTo("ride", landing);
  const roads = () =>
    textsOf(landing, "street-road-line", "path", (line) => line.getAttribute("d"));
  const words = () => textsOf(landing, "street-words", "text", (word) => word.textContent);
  const glass = () =>
    landing.querySelector<HTMLElement>("#street-glass .tone-line")?.dataset["voice"];
  const [womansRoad, place] = [roads(), window.scrollY];
  expect(words()).toContain("kâ");
  const word = landing.querySelector<HTMLElement>("#street-ride .change-word");
  if (word === null) throw new Error("The ride has no polite word.");
  expect(isInPicture(word)).toBe(true);
  word.click();
  expect(words()).toContain("kráp");
  expect(roads()).not.toEqual(womansRoad);
  expect(window.scrollY).toBe(place);
  await expect.poll(() => landing.querySelector(".sounds-now")?.id).toBe("street-road");
  expect(glass()).toBe("male");
  word.click();
  expect(roads()).toEqual(womansRoad);
  expect(glass()).toBe("female");
});

test("the cat, the dog and the bee move the head with the voice", async () => {
  const { landing } = await mountFilm();
  for (const face of ["cat", "dog", "bee"] as const) {
    const springs = createSprings();
    const faces = createFaces(landing, springs);
    const heads = landing.querySelectorAll(
      `[data-id="street-${face}-head"], [data-id="street-night-${face}-head"]`,
    );
    const turns = () => [...heads].map((head) => head.getAttribute("transform"));
    faces.draw();
    const still = turns();
    faces.speak(face, 1);
    for (let step = 0; step < 25; step++)
      for (const one of Object.values(springs)) swing(one, 0.004);
    faces.draw();
    for (const [index, turned] of turns().entries()) expect(turned).not.toBe(still[index]);
  }
});

test("the pulse of Play stays clear of the text beside it", async () => {
  await page.viewport(360, 640);
  const { landing } = await mountFilm();
  const pulse = [...document.styleSheets, ...document.adoptedStyleSheets]
    .flatMap((sheet) => allRules(sheet.cssRules))
    .find((rule) => rule instanceof CSSKeyframesRule && rule.name === "street-call");
  if (!(pulse instanceof CSSKeyframesRule)) throw new Error("Play has no pulse.");
  const grows = Number(pulse.findRule("to")?.style.transform.match(/scale\(([\d.]+)\)/)?.[1]);
  for (const place of ["#street-ride", "#street-topic"]) {
    const disc = landing.querySelector(`${place} .disc`);
    const english = landing.querySelector(`${place} .english`);
    if (disc === null || english === null) throw new Error(`${place} has no Play.`);
    const { left, width } = boxOf(disc);
    const words = document.createRange();
    words.selectNodeContents(english);
    const beside = [...words.getClientRects()]
      .map((row) => row.left)
      .filter((x) => x > left + width);
    expect(beside.length).toBeGreaterThan(0);
    expect(left + width * (0.5 + grows / 2)).toBeLessThanOrEqual(Math.min(...beside));
  }
});

const speakers = [
  ["stall", "percent", '[data-id="street-cat"] [data-part="mouth"]'],
  ["driver", "ahead", '[data-id="street-dog-jaw"]'],
  ["end", "percent", '[data-id="street-night-cat"] [data-part="mouth"]'],
  ["end", "ahead", '[data-id="street-night-dog-jaw-back"]'],
  ["end", "come", '[data-id="street-night-bee-mouth"]'],
] as const;

function placeOf(transform: string): readonly number[] {
  const { a, b, e, f } = new DOMMatrix(transform);
  return [Math.round(100 * a), Math.round(100 * b), Math.round(e), Math.round(f)];
}

function allRules(rules: CSSRuleList): readonly CSSRule[] {
  return [...rules].flatMap((rule) =>
    rule instanceof CSSGroupingRule ? [rule, ...allRules(rule.cssRules)] : [rule],
  );
}

function textsOf(
  landing: HTMLElement,
  drawing: string,
  part: string,
  read: (one: Element) => string | null,
): readonly (string | null)[] {
  return [...landing.querySelectorAll(`[data-id="${drawing}"] ${part}`)].map(read);
}

function rightOf(part: Element): number {
  return part.getBoundingClientRect().right;
}
