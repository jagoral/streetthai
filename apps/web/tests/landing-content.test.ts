import { createContentCatalog, politeWords, voices } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { landingPhrases, loadLandingContent } from "../src/features/landing/landing-content.ts";
import { distanceLeft } from "../src/features/landing/spring.ts";

for (const mode of ["internal", "user-testing", "live"] as const) {
  const catalog = createContentCatalog(mode, committedLibrary);

  test(`${mode}: the landing page tells the true number of free phrases`, async () => {
    const free = catalog.phrases.filter(({ access }) => access === "free").length;
    expect(landingPhrases(catalog).freePhrases).toBe(free);
    expect((await loadLandingContent(catalog))?.freePhrases).toBe(free === 0 ? undefined : free);
  });

  test(`${mode}: its phrase is free and ends with the polite word in both voices`, async () => {
    const content = await loadLandingContent(catalog);
    if (content === undefined) return;
    const { access, lines } = content.phrase;
    expect(access).toBe("free");
    for (const voice of voices) {
      const { particle, syllables } = lines[voice];
      expect(particle).toBeDefined();
      expect(syllables.at(-1)).toEqual(politeWords[voice].syllable);
      expect(syllables.at(-2)?.joinsNext).toBe(false);
    }
  });
}

test("the phrase is the first of Greetings and small talk, once that Topic is there", () => {
  const [published] = createContentCatalog("internal", committedLibrary).topics;
  if (published === undefined) throw new Error("the library is empty");
  const first = { ...published, id: "first-days" };
  const scenes = first.scenes.map((scene) => ({
    ...scene,
    phrases: scene.phrases.map((phrase) => ({ ...phrase, id: `greeting-${phrase.id}` })),
  }));
  const greetings = { ...first, id: "greetings", scenes };
  expect(landingPhrases({ topics: [first, greetings] }).first?.id).toMatch(/^greeting-/);
  expect(landingPhrases({ topics: [first] }).first?.id).toBe(first.scenes[0]?.phrases[0]?.id);
  expect(landingPhrases({ topics: [] })).toEqual({ first: undefined, freePhrases: 0 });
});

test("a glide starts where things are, never goes past its place, and ends exactly there", () => {
  const places = Array.from({ length: 53 }, (_, step) => leftAt(step * 10));
  expect(places[0]).toBe(100);
  expect(places.at(-1)).toBe(0);
  for (const [index, place] of places.entries()) {
    expect(place).toBeGreaterThanOrEqual(0);
    expect(place).toBeLessThanOrEqual(places[index - 1] ?? 100);
  }
});

test("a glide that waits stays where it is, and one with a speed keeps it at first", () => {
  const start = { left: 100, speed: 0 };
  expect(distanceLeft(start, { ms: 99, delay: 100, duration: 520 })).toBe(100);
  const moving = { left: 100, speed: 0.5 };
  expect(distanceLeft(moving, { ms: 1, delay: 0, duration: 400 })).toBeGreaterThan(100);
});

function leftAt(ms: number): number {
  return distanceLeft({ left: 100, speed: 0 }, { ms, delay: 0, duration: 520 });
}
