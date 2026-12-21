import { describe, expect, test } from "vitest";
import {
  buildModes,
  createContentCatalog,
  InvalidBuildModeError,
  packEntriesFrom,
  parseBuildMode,
  parseStudioPack,
  StudioPackError,
  type PackEntry,
} from "../index.ts";
import { dish, pack, phraseCard, priceItem } from "./builders.ts";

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
const entries = packEntriesFrom(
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
    const catalog = createContentCatalog("internal", entries);
    expect(ids(await catalog.listPhrases())).toEqual([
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
    const catalog = createContentCatalog("user-testing", entries);
    expect(ids(await catalog.listPhrases())).toEqual([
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
    const catalog = createContentCatalog("live", entries);
    expect(ids(await catalog.listPhrases())).toEqual(["p-generated", "p-audited"]);
    expect(ids(await catalog.listPrices())).toEqual(["spot-price"]);
    expect((await catalog.listDishes()).map((item) => item.slug)).toEqual(["spot-dish"]);
  });

  test("placeholder items never load in user-testing or live", async () => {
    for (const mode of ["user-testing", "live"] as const) {
      const catalog = createContentCatalog(mode, entries);
      const [phrases, prices, dishes] = await Promise.all([
        catalog.listPhrases(),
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
      packEntriesFrom([
        parseStudioPack(
          pack({
            automatedChecksPassed: false,
            spotCheck: { passed: true, reviewer: "TFL reviewer", date: "2026-12-01" },
          }),
        ),
      ]),
    );
    expect(await catalog.listPhrases()).toEqual([]);
  });

  test("loads packs lazily on demand, caches each pack once, and supports pack-scoped lookups", async () => {
    const loads: string[] = [];
    const lazyEntries: readonly PackEntry[] = [spotChecked, checksOnly].map((raw) => ({
      id: raw.id,
      async load() {
        loads.push(raw.id);
        return raw;
      },
    }));
    const catalog = createContentCatalog("user-testing", lazyEntries);

    expect(loads).toEqual([]);
    const onlyChecks = await catalog.listPhrases("checks-only");
    expect(ids(onlyChecks)).toEqual(["checks-generated"]);
    expect(loads).toEqual(["checks-only"]);

    const loadedPack = await catalog.loadPack("checks-only");
    expect(loadedPack?.id).toBe("checks-only");
    expect(loads).toEqual(["checks-only"]);

    const foundPhrase = await catalog.getPhrase("p-audited");
    expect(foundPhrase?.id).toBe("p-audited");
    expect(loads).toEqual(["checks-only", "spot-checked"]);

    const foundDish = await catalog.getDish("spot-dish");
    expect(foundDish?.slug).toBe("spot-dish");
    expect(await catalog.getDish("missing")).toBeUndefined();
    expect(await catalog.listPacks()).toEqual([
      {
        id: "spot-checked",
        automatedChecksPassed: true,
        spotCheck: { passed: true, reviewer: "TFL reviewer", date: "2026-12-01" },
        counts: { phrases: 2, prices: 1, dishes: 1 },
      },
      {
        id: "checks-only",
        automatedChecksPassed: true,
        spotCheck: null,
        counts: { phrases: 1, prices: 1, dishes: 1 },
      },
    ]);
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
