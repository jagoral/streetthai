import type { Voice } from "@streetthai/content";
import { expect, test } from "vitest";
import {
  fitConversationLine,
  roughRuler,
  type LineRoom,
} from "../src/features/conversation/line-fit.ts";
import {
  keysOf,
  noChoices,
  type Choices,
  type StepKey,
} from "../src/features/conversation/conversation-places.ts";
import { stepOf } from "../src/features/conversation/conversation-steps.ts";
import { nameWords } from "../src/features/conversation/word-names.ts";
import { conversation } from "./conversation-library.ts";

const phone: LineRoom = {
  width: 342,
  largest: 60,
  largestInTwoRows: 46,
  smallest: 34,
  least: 19,
  meaningHeight: 26,
};

test("every line fits every width, and no word is cut or left out", () => {
  for (const voice of ["male", "female"] as const satisfies readonly Voice[]) {
    for (const occupation of conversation.occupations) {
      for (const key of keysOf("talk", noChoices)) {
        const choices = { ...noChoices, occupation: occupation.id };
        const step = stepOf(conversation, key, { voice, choices });
        for (const width of [120, 280, 342, 432]) {
          const line = fitConversationLine(
            step,
            { choices, isOpen: false },
            { ...phone, width },
            roughRuler,
          );
          expect(line.width, `${key} at ${width}`).toBeLessThanOrEqual(width);
          expect(line.words).toHaveLength(step.words.length);
          expect(line.strokes).toHaveLength(step.line.syllables.length);
        }
      }
    }
  }
});

test("a short line stands on one row, the longest on two, and on a narrow page on more", () => {
  expect(fit("hello").rows).toBe(1);
  expect(fit("nice").rows).toBe(2);
  expect(fit("nice", noChoices, 120).rows).toBeGreaterThan(2);
});

test("a name that is wider than the page takes more rows of letters, and is never cut", () => {
  const name = "Maximiliana Konstantynopolitanczykiewicz";
  const cutAt = (width: number) => {
    const line = fit("own-name", { ...noChoices, name }, width);
    expect(line.width).toBeLessThanOrEqual(width);
    return line.words[1]?.letterRows;
  };
  expect([cutAt(120), cutAt(342)]).toEqual([4, 1]);
});

test("the gap has one stroke without a tone, as wide as the name in it", () => {
  const empty = fit("own-name", { ...noChoices, name: "" });
  const long = fit("own-name", { ...noChoices, name: "Maximiliana" });
  const gapOf = ({ strokes }: typeof empty) => strokes.filter(({ tone }) => tone === undefined);
  expect([gapOf(empty).length, gapOf(long).length]).toEqual([1, 1]);
  expect(empty.words[1]?.meaning).toBe("your name");
  expect(long.words[1]?.own).toBe("Maximiliana");
  expect(long.width).toBeLessThanOrEqual(342);
});

test("a word that the next line says too keeps its name, and the others go into the small line", () => {
  const steps = keysOf("learn", noChoices).map((key) =>
    stepOf(conversation, key, { voice: "male", choices: { ...noChoices, country: "from-poland" } }),
  );
  const names = nameWords(steps);
  const [ownName, askName] = [names[1], names[2]];
  expect(askName?.line[0], "chʉ̂ʉ stays").toBe(ownName?.line[0]);
  expect(askName?.before[0]).toBe(`${ownName?.line[0]}-small`);
  const [asks, answers] = [names[4], names[5]];
  expect(answers?.line.slice(0, 2)).toEqual(asks?.line.slice(0, 2));
  expect(answers?.before[2], "nǎi becomes small").toBe(asks?.line[2]);
  for (const { line, before } of names) {
    expect(new Set([...line, ...before]).size).toBe(line.length + before.length);
  }
});

function fit(key: StepKey, choices: Choices = noChoices, width = 342) {
  const step = stepOf(conversation, key, { voice: "male", choices });
  return fitConversationLine(
    step,
    { choices, isOpen: key === "own-name" },
    { ...phone, width },
    roughRuler,
  );
}
