import { describe, expect, test } from "vitest";
import {
  buildModes,
  createContentCatalog,
  indexOf,
  InvalidBuildModeError,
  libraryFrom,
  parseBuildMode,
  parseStudioPack,
  StudioPackError,
} from "../index.ts";
import { cardsOf, dish, pack, phraseCard, priceItem } from "./builders.ts";

const mixedPhrases = [
  phraseCard({ id: "p-placeholder", status: "placeholder" }),
  phraseCard({ id: "p-generated", status: "generated" }),
  phraseCard({ id: "p-audited", status: "audited" }),
];

const spotChecked = pack({
  id: "spot-checked",
  spotCheck: { passed: true, reviewer: "TFL reviewer", date: "2026-12-01" },
  phrases: mixedPhrases,
  prices: [
    priceItem({ id: "spot-price" }),
    priceItem({ id: "spot-placeholder", status: "placeholder" }),
  ],
  dishes: [dish({ slug: "spot-dish" })],
});
const checksOnly = pack({
  id: "checks-only",
  phrases: [phraseCard({ id: "checks-generated" })],
  prices: [priceItem({ id: "checks-price" })],
  dishes: [dish({ slug: "checks-dish" })],
});
const failedSpotCheck = pack({
  id: "failed-spot-check",
  spotCheck: { passed: false, reviewer: "TFL reviewer", date: "2026-12-02" },
  phrases: [phraseCard({ id: "failed-generated" })],
  prices: [],
  dishes: [],
});
const unchecked = pack({
  id: "unchecked",
  automatedChecksPassed: false,
  phrases: [phraseCard({ id: "unchecked-placeholder", status: "placeholder" })],
  dishes: [dish({ slug: "unchecked-dish", status: "placeholder" })],
});
const library = libraryFrom(
  [spotChecked, checksOnly, failedSpotCheck, unchecked].map(parseStudioPack),
);

interface Identified {
  readonly id: string;
}

const ids = (items: readonly Identified[]) => items.map((item) => item.id);

describe("parseBuildMode", () => {
  test("exposes the three build modes from ADR-0009", () => {
    expect(buildModes).toEqual(["internal", "user-testing", "live"]);
  });

  test("defaults blank or missing values and validates configured modes", () => {
    expect(parseBuildMode(undefined)).toBe("internal");
    expect(parseBuildMode("  ")).toBe("internal");
    expect(parseBuildMode(undefined, "live")).toBe("live");
    for (const mode of buildModes) {
      expect(parseBuildMode(` ${mode} `)).toBe(mode);
    }
    expect(() => parseBuildMode("staging")).toThrow(InvalidBuildModeError);
  });
});

describe("createContentCatalog", () => {
  test("internal mode loads every pack and status, placeholder included", async () => {
    const catalog = createContentCatalog("internal", library);
    expect(ids(catalog.phrases)).toEqual([
      "p-placeholder",
      "p-generated",
      "p-audited",
      "checks-generated",
      "failed-generated",
      "unchecked-placeholder",
    ]);
    expect((await catalog.listDishes()).map((item) => item.slug)).toContain("unchecked-dish");
  });

  test("user-testing mode loads generated and audited items from packs that passed the automated checks", async () => {
    const catalog = createContentCatalog("user-testing", library);
    expect(ids(catalog.phrases)).toEqual([
      "p-generated",
      "p-audited",
      "checks-generated",
      "failed-generated",
    ]);
    expect(ids(await catalog.listPrices())).toEqual(["spot-price", "checks-price"]);
    expect((await catalog.listDishes()).map((item) => item.slug)).toEqual([
      "spot-dish",
      "checks-dish",
    ]);
  });

  test("live mode loads only packs whose spot-check passed", async () => {
    const catalog = createContentCatalog("live", library);
    expect(ids(catalog.phrases)).toEqual(["p-generated", "p-audited"]);
    expect(ids(await catalog.listPrices())).toEqual(["spot-price"]);
    expect((await catalog.listDishes()).map((item) => item.slug)).toEqual(["spot-dish"]);
  });

  test("placeholder items never load in user-testing or live", async () => {
    for (const mode of ["user-testing", "live"] as const) {
      const catalog = createContentCatalog(mode, library);
      const [phrases, prices, dishes] = await Promise.all([
        cardsOf(catalog),
        catalog.listPrices(),
        catalog.listDishes(),
      ]);
      const statuses = [...phrases, ...prices, ...dishes].map((item) => item.status);
      expect(statuses).not.toContain("placeholder");
    }
  });

  test("a spot-check pass does not admit a pack that failed the automated checks", async () => {
    const catalog = createContentCatalog(
      "live",
      libraryFrom([
        parseStudioPack(
          pack({
            automatedChecksPassed: false,
            spotCheck: { passed: true, reviewer: "TFL reviewer", date: "2026-12-01" },
          }),
        ),
      ]),
    );
    expect(catalog.phrases).toEqual([]);
  });

  test("loads a pack on the first request for something in it, and once", async () => {
    const loads: string[] = [];
    const packs = [spotChecked, checksOnly].map(parseStudioPack);
    const catalog = createContentCatalog("user-testing", {
      loadOrderLines: async () => [],
      loadVerbLines: async () => [],
      index: indexOf(packs),
      entries: packs.map((loaded) => ({
        id: loaded.id,
        async load() {
          loads.push(loaded.id);
          return loaded;
        },
      })),
    });
    expect(catalog.phrases).toHaveLength(3);
    expect(catalog.dishes).toHaveLength(2);
    expect(catalog.priceCount).toBe(2);
    expect(loads).toEqual([]);

    expect(catalog.peekPhrase("checks-generated")).toBeUndefined();
    expect((await catalog.loadTopic("checks-only"))?.summary).toBe(catalog.topics[1]);
    expect((await catalog.getPhrase("checks-generated"))?.id).toBe("checks-generated");
    expect(catalog.peekPhrase("checks-generated")?.id).toBe("checks-generated");
    expect(await catalog.getPhrase("p-placeholder")).toBeUndefined();
    expect(loads).toEqual(["checks-only"]);

    expect((await catalog.getDish("spot-dish"))?.slug).toBe("spot-dish");
    expect(await catalog.getDish("missing")).toBeUndefined();
    expect(loads).toEqual(["checks-only", "spot-checked"]);
  });

  test("parseStudioPack throws a StudioPackError naming each broken field", () => {
    const broken = pack({
      phrases: [
        phraseCard({ lines: { male: dish().sentences.female, female: dish().sentences.female } }),
      ],
    });
    expect(() => parseStudioPack(broken)).toThrow(StudioPackError);
    expect(() => parseStudioPack(broken)).toThrow(/^A Studio Pack is invalid:/);
    expect(problemsOf(broken)).toEqual([
      "phrases.0.lines.male.particle: A male line ends with kráp, not kâ.",
    ]);
  });
});

function problemsOf(input: object): readonly string[] {
  try {
    parseStudioPack(input);
  } catch (error) {
    if (error instanceof StudioPackError) return error.problems;
    throw error;
  }
  throw new Error("expected parseStudioPack to throw");
}
