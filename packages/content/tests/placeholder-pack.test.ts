import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import {
  createContentCatalog,
  libraryFrom,
  parseStudioPack,
  voices,
  type Syllable,
  type Voice,
} from "../index.ts";
import { cardsOf } from "./builders.ts";

const repoRoot = join(import.meta.dirname, "../../..");
const committedThaiSources = [
  "src/content/fixtures/g2p-golden-corpus.json",
  "internal-docs/product-vision/06-thai-phonetics-and-tone-system.md",
  "internal-docs/product-vision/07-ux-wireframes-and-core-flows.md",
].map((path) => readFileSync(join(repoRoot, path), "utf8"));

const politePair = /ครับ\/(ค่ะ|คะ)/g;

const decisionsLogExceptions = ["dish pad-kra-pao female"];

const placeholderLibrary = libraryFrom([
  parseStudioPack(
    JSON.parse(
      readFileSync(join(repoRoot, "src/content/fixtures/placeholder-thin-slice.json"), "utf8"),
    ),
  ),
]);
const internalCatalog = createContentCatalog("internal", placeholderLibrary);
const seed = {
  phrases: await cardsOf(internalCatalog),
  prices: await internalCatalog.listPrices(),
  dishes: await internalCatalog.listDishes(),
};

describe("placeholder fixture pack", () => {
  test("holds enough phrases, prices and dishes to exercise each thin-slice route", () => {
    expect(seed.phrases.length).toBeGreaterThanOrEqual(5);
    expect(seed.prices.length).toBeGreaterThanOrEqual(4);
    expect(seed.dishes.length).toBeGreaterThanOrEqual(1);
  });

  test("marks every item placeholder, so user-testing and live builds load none of it", async () => {
    const statuses = [...seed.phrases, ...seed.prices, ...seed.dishes].map((item) => item.status);
    expect(new Set(statuses)).toEqual(new Set(["placeholder"]));
    for (const mode of ["user-testing", "live"] as const) {
      const catalog = createContentCatalog(mode, placeholderLibrary);
      expect(catalog.phrases).toEqual([]);
      expect(await catalog.listPrices()).toEqual([]);
      expect(await catalog.listDishes()).toEqual([]);
    }
  });

  test("uses unique phrase ids, price amounts and dish slugs", () => {
    expect(new Set(seed.phrases.map((item) => item.id)).size).toBe(seed.phrases.length);
    expect(new Set(seed.prices.map((item) => item.amount)).size).toBe(seed.prices.length);
    expect(new Set(seed.dishes.map((item) => item.slug)).size).toBe(seed.dishes.length);
  });

  test("copies every Thai line verbatim from committed Thai, or from its voice's side of a ครับ/ค่ะ or ครับ/คะ pair", () => {
    const uncommitted = seedThai()
      .filter(
        ({ voice, thai }) => !committedThaiSources.some((source) => carries(source, voice, thai)),
      )
      .map(({ where }) => where);
    expect(uncommitted).toEqual(decisionsLogExceptions);
  });

  test("reads a polite pair as one particle per voice, never a free particle swap", () => {
    const source = "ซักผ้าเสร็จหรือยังครับ/คะ";
    expect(carries(source, "male", "ซักผ้าเสร็จหรือยังครับ")).toBe(true);
    expect(carries(source, "female", "ซักผ้าเสร็จหรือยังคะ")).toBe(true);
    expect(carries(source, "female", "ซักผ้าเสร็จหรือยังค่ะ")).toBe(false);
    expect(carries(source, "female", "ซักผ้าเสร็จหรือยังครับ")).toBe(false);
    expect(carries("ค่าเข้าชม ๙๕ บาทครับ", "female", "ค่าเข้าชม ๙๕ บาทค่ะ")).toBe(false);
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

interface SeedLine {
  readonly where: string;
  readonly voice: Voice;
  readonly thai: string;
}

interface SeedThaiLine {
  readonly thai: string;
}

function seedThai(): SeedLine[] {
  return [
    ...seed.phrases.flatMap((card) => linesOf("phrase", card.id, card.lines)),
    ...seed.prices.flatMap((item) => linesOf("price", item.id, item.lines)),
    ...seed.dishes.flatMap((item) => linesOf("dish", item.slug, item.sentences)),
  ];
}

function linesOf(
  kind: string,
  id: string,
  lines: Partial<Readonly<Record<Voice, SeedThaiLine>>>,
): SeedLine[] {
  return voices.flatMap((voice) => {
    const line = lines[voice];
    return line === undefined ? [] : [{ where: `${kind} ${id} ${voice}`, voice, thai: line.thai }];
  });
}

function seedSyllables(): Syllable[] {
  return [
    ...seed.phrases.flatMap((card) => [
      ...card.lines.male.syllables,
      ...card.lines.female.syllables,
    ]),
    ...seed.prices.flatMap((item) => voices.flatMap((voice) => item.lines[voice]?.syllables ?? [])),
    ...seed.dishes.flatMap((item) => [
      ...item.sentences.male.syllables,
      ...item.sentences.female.syllables,
    ]),
  ];
}

function carries(source: string, voice: Voice, thai: string): boolean {
  return source.replaceAll(politePair, voice === "male" ? "ครับ" : "$1").includes(thai);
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
