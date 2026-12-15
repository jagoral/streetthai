import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { loadContent, type Syllable } from "../index.ts";

const repoRoot = join(import.meta.dirname, "../../..");
const committedThaiSources = [
  "src/content/fixtures/g2p-golden-corpus.json",
  "internal-docs/product-vision/06-thai-phonetics-and-tone-system.md",
  "internal-docs/product-vision/07-ux-wireframes-and-core-flows.md",
].map((path) => readFileSync(join(repoRoot, path), "utf8"));

const seed = loadContent("internal");

describe("placeholder seed", () => {
  test("holds enough phrases, prices and dishes to exercise each thin-slice route", () => {
    expect(seed.phrases.length).toBeGreaterThanOrEqual(5);
    expect(seed.prices.length).toBeGreaterThanOrEqual(4);
    expect(seed.dishes.length).toBeGreaterThanOrEqual(1);
  });

  test("marks every item placeholder, so user-testing and live builds load none of it", () => {
    const statuses = [...seed.phrases, ...seed.prices, ...seed.dishes].map((item) => item.status);
    expect(new Set(statuses)).toEqual(new Set(["placeholder"]));
    for (const mode of ["user-testing", "live"] as const) {
      expect(loadContent(mode)).toEqual({ phrases: [], prices: [], dishes: [] });
    }
  });

  test("uses unique phrase ids, price amounts and dish slugs", () => {
    expect(new Set(seed.phrases.map((item) => item.id)).size).toBe(seed.phrases.length);
    expect(new Set(seed.prices.map((item) => item.amount)).size).toBe(seed.prices.length);
    expect(new Set(seed.dishes.map((item) => item.slug)).size).toBe(seed.dishes.length);
  });

  test("copies every Thai string from Thai already committed, up to the polite particle", () => {
    const sources = committedThaiSources.map(canonicalThai);
    const uncommitted = seedThai().filter(
      (thai) => !sources.some((source) => source.includes(canonicalThai(thai))),
    );
    expect(uncommitted).toEqual([]);
  });

  test("copies every Sound Spelling syllable from committed Sound Spelling", () => {
    const committed = new Set(committedThaiSources.flatMap(soundSpellingTokens));
    const uncommitted = seedSyllables()
      .map((syllable) => syllable.soundSpelling)
      .filter((soundSpelling) => !committed.has(soundSpelling));
    expect(uncommitted).toEqual([]);
  });

  test("gives every syllable the tone its Sound Spelling diacritic marks", () => {
    const mismatched = seedSyllables().filter(
      (syllable) => syllable.tone !== toneOf(syllable.soundSpelling),
    );
    expect(mismatched).toEqual([]);
  });
});

function seedThai(): string[] {
  return [
    ...seed.phrases.flatMap((card) => [card.lines.male.thai, card.lines.female.thai]),
    ...seed.prices.map((item) => item.thai),
    ...seed.dishes.flatMap((item) => [item.sentences.male.thai, item.sentences.female.thai]),
  ];
}

function seedSyllables(): Syllable[] {
  return [
    ...seed.phrases.flatMap((card) => [
      ...card.lines.male.syllables,
      ...card.lines.female.syllables,
    ]),
    ...seed.prices.flatMap((item) => item.syllables),
    ...seed.dishes.flatMap((item) => [
      ...item.sentences.male.syllables,
      ...item.sentences.female.syllables,
    ]),
  ];
}

function canonicalThai(text: string): string {
  return text.replaceAll(/ครับ\/(?:ค่ะ|คะ)|ครับ|ค่ะ|คะ/g, "<particle>");
}

function soundSpellingTokens(text: string): string[] {
  return text
    .normalize("NFC")
    .split(/[\s\-/`"(),.?!*:;[\]]+/)
    .filter((token) => token !== "");
}

function toneOf(soundSpelling: string): Syllable["tone"] {
  const marks = soundSpelling.normalize("NFD");
  if (marks.includes("̀")) return "low";
  if (marks.includes("̂")) return "falling";
  if (marks.includes("́")) return "high";
  if (marks.includes("̌")) return "rising";
  return "mid";
}
