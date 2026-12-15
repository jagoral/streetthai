import { describe, expect, test } from "vitest";
import { buildModes, loadContent, parseStudioPack, StudioPackError } from "../index.ts";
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
const packs = [spotChecked, checksOnly, failedSpotCheck, unchecked].map(parseStudioPack);

interface Identified {
  readonly id: string;
}

const ids = (items: readonly Identified[]) => items.map((item) => item.id);

describe("loadContent", () => {
  test("exposes the three build modes from ADR-0009", () => {
    expect(buildModes).toEqual(["internal", "user-testing", "live"]);
  });

  test("internal mode loads every pack and status, placeholder included", () => {
    const content = loadContent("internal", packs);
    expect(ids(content.phrases)).toEqual([
      "p-placeholder",
      "p-generated",
      "p-audited",
      "checks-generated",
      "failed-generated",
      "unchecked-placeholder",
    ]);
    expect(content.dishes.map((item) => item.slug)).toContain("unchecked-dish");
  });

  test("user-testing mode loads generated and audited items from packs that passed the automated checks", () => {
    const content = loadContent("user-testing", packs);
    expect(ids(content.phrases)).toEqual([
      "p-generated",
      "p-audited",
      "checks-generated",
      "failed-generated",
    ]);
    expect(ids(content.prices)).toEqual(["spot-price", "checks-price"]);
    expect(content.dishes.map((item) => item.slug)).toEqual(["spot-dish", "checks-dish"]);
  });

  test("live mode loads only packs whose spot-check passed", () => {
    const content = loadContent("live", packs);
    expect(ids(content.phrases)).toEqual(["p-generated", "p-audited"]);
    expect(ids(content.prices)).toEqual(["spot-price"]);
    expect(content.dishes.map((item) => item.slug)).toEqual(["spot-dish"]);
  });

  test("placeholder items never load in user-testing or live", () => {
    for (const mode of ["user-testing", "live"] as const) {
      const content = loadContent(mode, packs);
      const statuses = [...content.phrases, ...content.prices, ...content.dishes].map(
        (item) => item.status,
      );
      expect(statuses).not.toContain("placeholder");
    }
  });

  test("a spot-check pass does not admit a pack that failed the automated checks", () => {
    const content = loadContent("live", [
      parseStudioPack(
        pack({
          automatedChecksPassed: false,
          spotCheck: { passed: true, reviewer: "TFL reviewer", date: "2026-12-01" },
        }),
      ),
    ]);
    expect(content.phrases).toEqual([]);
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
