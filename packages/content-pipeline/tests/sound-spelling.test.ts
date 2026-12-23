import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { tones } from "@streetthai/ui";
import { soundSpellingProblems } from "../index.ts";

const corpus = z
  .array(z.object({ id: z.string(), soundSpelling: z.string(), tones: z.array(z.enum(tones)) }))
  .parse(
    JSON.parse(
      readFileSync(
        join(import.meta.dirname, "../../../src/content/fixtures/g2p-golden-corpus.json"),
        "utf8",
      ),
    ),
  );

describe("soundSpellingProblems", () => {
  test("accepts every golden-corpus syllable with its recorded tone", () => {
    const rejected = corpus.flatMap((entry) =>
      entry.soundSpelling
        .split(/[\s-]+/)
        .flatMap((spelling, index) =>
          soundSpellingProblems(spelling, entry.tones[index] ?? "mid").map(
            (problem) => `${entry.id} ${problem}`,
          ),
        ),
    );
    expect(rejected).toEqual([]);
  });

  test("rejects every golden-corpus syllable under each of the four other tones", () => {
    const accepted = corpus.flatMap((entry) =>
      entry.soundSpelling.split(/[\s-]+/).flatMap((spelling, index) =>
        tones
          .filter((tone) => tone !== entry.tones[index])
          .filter((tone) => soundSpellingProblems(spelling, tone).length === 0)
          .map((tone) => `${entry.id} ${spelling} ${tone}`),
      ),
    );
    expect(accepted).toEqual([]);
  });

  test.each([
    ["phèt", "low"],
    ["khráp", "high"],
    ["thîi", "falling"],
    ["krábp", "high"],
    ["mây", "falling"],
    ["jàay", "low"],
    ["kàaw", "low"],
    ["Kráp", "high"],
    ["sà-gɛɛn", "low"],
    ["ma\u0301\u0300a", "high"],
    ["maá", "high"],
    ["mā", "mid"],
    ["ma\u0301i", "high"],
    ["", "mid"],
  ] as const)("rejects %j (%s)", (spelling, tone) => {
    expect(soundSpellingProblems(spelling, tone)).not.toEqual([]);
  });

  test.each(["krap", "sa", "pět"])(
    "rejects the stopped syllable %j without a stopped tone",
    (spelling) => {
      expect(soundSpellingProblems(spelling, spelling === "pět" ? "rising" : "mid")).not.toEqual(
        [],
      );
    },
  );
});
