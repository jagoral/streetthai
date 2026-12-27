import {
  createContentCatalog,
  type ContentCatalog,
  type LoadedBuildUp,
  type Voice,
} from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { followWords, spokenStep } from "../src/features/build-up/step-words.ts";
import { buildUpCatalog } from "./build-up-library.ts";

test("a word is the same word in every step, wherever another one comes to stand", async () => {
  const { words, steps } = followWords((await buildUp("can")).steps, "male");
  const said = steps.map((step) => step.words.map(({ id }) => id));
  const [can, orNot, pay, scan, polite] = [0, 1, 2, 3, 4];
  expect(said).toEqual([[can], [can, orNot], [pay, can, orNot], [scan, pay, can, orNot, polite]]);
  expect(words.map(({ id }) => id)).toEqual([scan, pay, can, orNot, polite]);
  expect(steps.map((step) => step.words.filter(({ isNew }) => isNew).length)).toEqual([1, 1, 1, 2]);
});

test("the polite word that changes its tone stays one word with two forms", async () => {
  const { words, steps } = followWords((await buildUp("eat")).steps, "female");
  const polite = steps[3]?.words.at(-1);
  expect(polite).toMatchObject({ id: steps[2]?.words.at(-1)?.id, isNew: false, form: 1 });
  expect(words.find(({ id }) => id === polite?.id)?.forms).toHaveLength(2);
});

test.each([
  ["frozen", buildUpCatalog, 8],
  ["committed", createContentCatalog("internal", committedLibrary), 11],
])(
  "no step of any Build-up in the %s library says its words in another order than the others",
  async (_name, catalog, count) => {
    const buildUps = catalog.topics.flatMap(({ scenes }) =>
      scenes.flatMap(({ buildUps: here }) => here),
    );
    expect(buildUps).toHaveLength(count);
    for (const { id } of buildUps) {
      const { steps: cards } = await buildUp(id, catalog);
      for (const voice of ["male", "female"] as const satisfies readonly Voice[]) {
        const { words, steps } = followWords(cards, voice);
        const order = words.map((word) => word.id);
        for (const step of steps) {
          const places = step.words.map((word) => order.indexOf(word.id));
          expect(places).toEqual(places.toSorted((one, other) => one - other));
        }
      }
    }
  },
);

test("a screen reader hears the meaning, the step, and each word with its tone", async () => {
  const words = followWords((await buildUp("can")).steps, "male");
  expect(spokenStep(words, 0)).toBe("Can. Step 1 of 4. dâai, falling tone.");
  expect(spokenStep(words, 2)).toBe(
    "Can I pay? Step 3 of 4. jàai, new, low tone, pay. dâai, falling tone, can. mái, high tone, yes or no?.",
  );
  expect(spokenStep(words, 3)).toContain("sà-gɛɛn, new, low, mid tones, scan.");
  expect(spokenStep(words, 3)).toContain("kráp, new, high tone, polite word.");
});

async function buildUp(
  id: string,
  catalog: ContentCatalog = buildUpCatalog,
): Promise<LoadedBuildUp> {
  const loaded = await catalog.getBuildUp(id);
  if (loaded === undefined) throw new Error(`the library has no Build-up ${id}`);
  return loaded;
}
