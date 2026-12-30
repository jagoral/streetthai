import { beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { FakeAudioPlayer } from "./fake-audio-player.ts";
import { loadStreetFilm, type StreetFilm } from "../src/features/landing/street/street-film.ts";
import { createFaces } from "../src/features/landing/street/film/faces.ts";
import { cutPlates } from "../src/features/landing/street/film/plates.ts";
import { timesOf, type ShownLine } from "../src/features/landing/street/film/said-lines.ts";
import { createSprings, swing } from "../src/features/landing/street/film/springs.ts";
import { createTalk } from "../src/features/landing/street/film/talk.ts";
import { poseAt } from "../src/features/landing/street/film/tracks.ts";
import { createWardrobe } from "../src/features/landing/street/film/wardrobe.ts";
import { mountLanding, street, useLandingStyles } from "./landing-harness.tsx";
import { boxOf, changeSize, type Box, type PageSize } from "./screen-checks.ts";

useLandingStyles();

beforeEach(async () => {
  await page.viewport(390, 844);
  window.scrollTo({ top: 0, behavior: "instant" });
});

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
  await goTo("app", landing);
  await inScene("app").getByRole("button", { name: "Hear “Less sweet, please.”" }).click();
  await page.getByRole("button", { name: "Turn off sound" }).click();
  await goTo("stall", landing);
  await inScene("stall").getByRole("button", { name: /^Hear/ }).click();
  await goTo("ride", landing);
  await inScene("ride").getByRole("button", { name: /^Hear/ }).click();
  await goTo("tone", landing);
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
  await goTo("stall", landing);
  await expect.poll(() => audio.started.at(-1)).toBe(percent?.said.clip.url);
  await page.getByRole("button", { name: "Turn off sound" }).click();
  await expect.poll(() => landing.querySelector(".sounds-now")).toBeNull();
  await goTo("ride", landing);
  await page.getByRole("button", { name: "Turn on sound" }).click();
  await expect.poll(() => audio.started.at(-1)).toBe(stop?.said.clip.url);
});

test("a scene that comes says its line only while the sound is on, and only once", async () => {
  const { landing } = await mountFilm();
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

test("a tap that comes just after a scene began to speak does not stop it", async () => {
  const { landing } = await mountFilm();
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
  await goTo("end", landing);
  await changeSize(844, 390);
  await expect.poll(() => scenesInPicture(landing)).toEqual(["street-end"]);
  expect(window.scrollY).toBe(9 * 390);
});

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

test("a clip that does not load says so, and the next one takes the words away", async () => {
  const { audio } = await mountFilm();
  const hear = inScene("glass").getByRole("button", { name: /^Hear/ });
  await hear.click();
  audio.fail(new Error("no network"));
  await expect.element(page.getByText(/didn't play/)).toBeVisible();
  await hear.click();
  await expect.element(page.getByText(/didn't play/)).not.toBeInTheDocument();
});

test("whoever pulls the ball down turns far into near", async () => {
  const { landing } = await mountFilm();
  await goTo("tone", landing);
  expect(wordInPicture(landing)).toBe("glai");
  const [stage = landing, ball = landing] = landing.querySelectorAll("#street-stage, .handle");
  const { left, bottom } = boxOf(ball);
  await userEvent.dragAndDrop(ball, stage, { targetPosition: { x: left, y: bottom + 120 } });
  await expect.poll(() => wordInPicture(landing)).toBe("glâi");
});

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

const rideWindows: readonly PageSize[] = [
  [360, 640],
  [393, 745],
  [844, 390],
  [1280, 720],
  [2560, 1300],
];

test.for(rideWindows)(
  "in a window of %i by %i the title, Play and the words of the ride stand one under the other",
  async (size) => {
    await page.viewport(...size);
    const { landing } = await mountFilm();
    await goTo("ride", landing);
    const sides = ["#street-ride h2", "#street-road", '[data-thing="road-words"] text'].map(
      (part) => {
        const seen = [...landing.querySelectorAll(part)]
          .map(boxOf)
          .filter(({ width }) => width > 0);
        return {
          top: Math.min(...seen.map(({ top }) => top)),
          bottom: Math.max(...seen.map(({ top, height }) => top + height)),
        };
      },
    );
    const [title, play, words] = sides;
    expect(play?.top).toBeGreaterThan(title?.bottom ?? Number.NaN);
    expect(words?.top).toBeGreaterThan((play?.bottom ?? Number.NaN) - size[1] / 50);
    expect(words?.top).toBeLessThan(size[1] / 2);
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

const speakers = [
  ["stall", "percent", '[data-id="street-cat"] [data-part="mouth"]'],
  ["driver", "ahead", '[data-id="street-dog-jaw"]'],
  ["end", "percent", '[data-id="street-night-cat"] [data-part="mouth"]'],
  ["end", "ahead", '[data-id="street-night-dog-jaw-back"]'],
  ["end", "come", '[data-id="street-night-bee-mouth"]'],
] as const;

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

test.for(["cat", "dog", "bee"] as const)("the %s moves the head with the voice", async (face) => {
  const { landing } = await mountFilm();
  const springs = createSprings();
  const faces = createFaces(landing, springs);
  const heads = landing.querySelectorAll(
    `[data-id="street-${face}-head"], [data-id="street-night-${face}-head"]`,
  );
  const turns = () => [...heads].map((head) => head.getAttribute("transform"));
  faces.draw();
  const still = turns();
  faces.speak(face, 1);
  for (let step = 0; step < 25; step++) for (const one of Object.values(springs)) swing(one, 0.004);
  faces.draw();
  for (const [index, turned] of turns().entries()) expect(turned).not.toBe(still[index]);
});

test.for([
  [360, 640],
  [393, 660],
  [430, 830],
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
      light.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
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

test("in both voices the meanings of a line keep apart", async () => {
  await page.viewport(360, 640);
  const { landing } = await mountFilm();
  const changeVoice = () => landing.querySelector<HTMLElement>(".change-word")?.click();
  for (const word of ["kráp", "ká"]) {
    await expect.poll(() => landing.querySelector("#street-glass")?.textContent).toContain(word);
    for (const light of landing.querySelectorAll(".bulb")) {
      light.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
      for (const line of landing.querySelectorAll(
        ".topic-card:not(.is-out) .tone-line, .stop .say",
      ))
        expect(leastGap([...line.querySelectorAll(".word-meaning")])).toBeGreaterThan(4);
    }
    changeVoice();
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

test("on a phone each stop of the lights shows a Topic of its own", async () => {
  await page.viewport(393, 745);
  const { landing } = await mountFilm();
  await goTo("lights", landing);
  const shown = () => landing.querySelector(".topic-card:not(.is-out) .topic-name")?.textContent;
  expect(shown()).toBe("First days");
  const link = () => landing.querySelector(".topic-card:not(.is-out) .to-topic")?.textContent;
  expect(link()).toBe("See all 23 free phrases");
  await userEvent.keyboard("{PageDown}");
  await expect.poll(shown).toBe("At a hotel");
  expect(link()).toBe("See all 23 phrases");
  landing.querySelectorAll<HTMLElement>(".bulb")[9]?.click();
  await expect.poll(shown).toBe("The weather");
  await userEvent.keyboard("{PageDown}");
  await expect.poll(shown).toBe("Plans with friends");
  await userEvent.keyboard("{PageUp}");
  await expect.poll(shown).toBe("The weather");
});

test.for([
  [360, 640],
  [393, 745],
  [430, 830],
] as const)(
  "on a phone of %i by %i no word of the last scene is cut off",
  async ([width, height]) => {
    await page.viewport(width, height);
    const { landing } = await mountFilm();
    const lines = [...landing.querySelectorAll("#street-end .at-home .tone-line")].map(boxOf);
    expect(lines).toHaveLength(3);
    for (const line of lines) {
      expect(line.left).toBeGreaterThanOrEqual(16);
      expect(line.left + line.width).toBeLessThanOrEqual(width - 16);
    }
  },
);

test("no words of a scene stay in the picture after somebody left it", async () => {
  await page.viewport(1440, 900);
  const { landing } = await mountFilm();
  for (const scene of ["app", "stall", "ride", "driver"]) {
    await goTo(scene, landing);
    const others = [...landing.querySelectorAll(`.scene:not(#street-${scene})`)];
    expect(others.map(strengthOf).filter((one) => one > 0)).toEqual([]);
  }
});

test("a button that left the picture gives the focus back, so that Space leads on", async () => {
  const { landing, audio } = await mountFilm();
  await goTo("stall", landing);
  landing.querySelector<HTMLElement>("#street-stall .say-it")?.focus();
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  await userEvent.keyboard("{PageDown}");
  await expect.poll(() => scenesInPicture(landing)).toEqual(["street-ride"]);
  expect(document.activeElement).toBe(document.body);
  await userEvent.keyboard("{Space}");
  await expect.poll(() => scenesInPicture(landing)).toEqual(["street-driver"]);
  expect(audio.started).toHaveLength(0);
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
    const stops: readonly number[] = width < 760 ? [4, 14, 20] : [4];
    for (const at of stops) {
      const light = lights[at];
      if (at !== stops[0]) await userEvent.keyboard("{PageDown}");
      await expect.poll(() => light !== undefined && isInPicture(light)).toBe(true);
      light?.click();
      if (beam === null || light === undefined) throw new Error("The light has no beam.");
      const corners = beam.style.clipPath.match(/-?[\d.]+/g)?.map(Number) ?? [];
      const { left, top, width: wide } = boxOf(beam);
      const zoom = wide / beam.offsetWidth;
      const own = boxOf(light);
      const from = left + (((corners[0] ?? 0) + (corners[2] ?? 0)) / 2) * zoom;
      expect(Math.abs(from - (own.left + own.width / 2))).toBeLessThan(2);
      expect(Math.abs(top - (own.top + own.height / 2))).toBeLessThan(2);
      const pool = landing.querySelector(".pool");
      if (pool === null) throw new Error("The lights have no pool.");
      expect(top + boxOf(beam).height).toBeGreaterThan(boxOf(pool).top + 20);
    }
  },
);

test("the Tab key brings the scene of a button into the picture", async () => {
  const { landing } = await mountFilm();
  await userEvent.keyboard("{Tab}");
  const swap = landing.querySelector<HTMLElement>("#street-swap");
  swap?.focus();
  await expect.poll(() => scenesInPicture(landing)).toEqual(["street-door"]);
  expect(document.activeElement).toBe(swap);
});

function meets(one: Box, other: Box): boolean {
  return (
    one.left < other.left + other.width &&
    other.left < one.left + one.width &&
    one.top < other.top + other.height &&
    other.top < one.top + one.height
  );
}

function shownOrder(): ShownLine {
  if (street === undefined) throw new Error("the library lacks a line of the street");
  return { id: "order", said: street.lines.order.said, times: timesOf(street.lines.order.said) };
}

interface Look {
  readonly html: string;
  readonly boxes: Readonly<Record<string, Box>>;
}

interface MountedFilm {
  readonly film: StreetFilm;
  readonly landing: HTMLElement;
  readonly audio: FakeAudioPlayer;
  readonly before: Look;
  readonly after: Look;
}

const closeTogether = ".bulb, .over-picture";

const parts = ["h1", ".say .tone-line", ".lead", ".start", ".note", ".logo"];

async function mountFilm(): Promise<MountedFilm> {
  const looks: Look[] = [];
  let film: StreetFilm | undefined;
  let landing: HTMLElement | undefined;
  const { audio } = mountLanding({
    loadFilm: async () => {
      const startFilm = await loadStreetFilm();
      return (options) => {
        landing = options.page;
        looks.push(lookOf(landing));
        film = startFilm(options);
        looks.push(lookOf(landing));
        return film;
      };
    },
  });
  await expect.poll(() => looks.length).toBe(2);
  const [before, after] = looks;
  if (film === undefined || landing === undefined || before === undefined || after === undefined)
    throw new Error("the film did not start");
  return { film, landing, audio, before, after };
}

function lookOf(landing: HTMLElement): Look {
  const boxes = parts.flatMap((part) => {
    const element = landing.querySelector(part);
    return element === null ? [] : [[part, boxOf(element)] as const];
  });
  return { html: writtenOf(landing), boxes: Object.fromEntries(boxes) };
}

function writtenOf(landing: HTMLElement): string {
  const copy = document.createElement("div");
  copy.innerHTML = landing.outerHTML;
  copy.querySelector(".sound")?.remove();
  return copy.innerHTML.replaceAll(/ (?:style|class)=""/g, "");
}

async function goTo(scene: string, landing: HTMLElement): Promise<void> {
  const buttons = [...landing.querySelectorAll(`#street-${scene} :is(a, button)`)];
  for (let presses = 0; presses < 15; presses++) {
    if (buttons.some(isInPicture)) return;
    await userEvent.keyboard("{PageDown}");
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }
  throw new Error(`no key leads to ${scene}`);
}

function placeOf(transform: string): readonly number[] {
  const { a, b, e, f } = new DOMMatrix(transform);
  return [Math.round(100 * a), Math.round(100 * b), Math.round(e), Math.round(f)];
}

function wordInPicture(landing: HTMLElement): string | undefined {
  const words = [...landing.querySelectorAll(":is(.far-word, .near-word)")];
  const shown = words.filter((word) => word.checkVisibility({ visibilityProperty: true }));
  return shown.map((word) => word.textContent).join(" and ");
}

function push(landing: HTMLElement, deltaY: number): void {
  const event = new WheelEvent("wheel", { deltaY, bubbles: true, cancelable: true });
  landing.querySelector("#street-stage")?.dispatchEvent(event);
}

function inScene(name: string) {
  return page.elementLocator(document.querySelector(`#street-${name}`) ?? document.body);
}

function scenesInPicture(landing: HTMLElement): readonly string[] {
  return [...landing.querySelectorAll(".scene:not(.is-gone)")].map(({ id }) => id);
}

function isInPicture(button: Element): boolean {
  const { left, top, width, height } = boxOf(button);
  return hits(button, left + width / 2, top + height / 2);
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

function hits(button: Element, x: number, y: number): boolean {
  return button.contains(document.elementFromPoint(x, y));
}

function strengthOf(words: Element): number {
  return Number(getComputedStyle(words).opacity);
}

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

function allRules(rules: CSSRuleList): readonly CSSRule[] {
  return [...rules].flatMap((rule) =>
    rule instanceof CSSGroupingRule ? [rule, ...allRules(rule.cssRules)] : [rule],
  );
}
