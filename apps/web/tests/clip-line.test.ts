import { expect, test } from "vitest";
import { createClipLine } from "../src/audio/clip-line.ts";

test("a tap takes over the request that already runs, and the clip loads once", async () => {
  const { line, asked, answer } = slowLine();
  const ahead = line.load("go");
  const tap = line.loadTapped("go");
  expect(line.isLoading("go")).toBe(true);
  await answer("go");
  await Promise.all([ahead, tap, line.load("go"), line.loadTapped("go")]);
  expect(asked).toEqual(["go low"]);
  expect(line.isLoading("go")).toBe(false);
});

test("three clips load ahead at a time, in their order", async () => {
  const { line, asked, answer } = slowLine();
  for (const url of ["go", "come", "eat", "drink", "buy"]) void line.load(url);
  expect(asked).toEqual(["go low", "come low", "eat low"]);
  await answer("come");
  expect(asked.slice(3)).toEqual(["drink low"]);
  await answer("go");
  expect(asked.slice(4)).toEqual(["buy low"]);
});

test("a tapped clip that waits for its turn loads at once, and nothing else starts until it is there", async () => {
  const { line, asked, answer } = slowLine();
  for (const url of ["go", "come", "eat", "drink", "buy"]) void line.load(url);
  void line.loadTapped("buy");
  await steps();
  expect(asked.slice(3)).toEqual(["buy high"]);
  void line.load("sit");
  for (const url of ["go", "come", "eat"]) await answer(url);
  expect(asked).toHaveLength(4);
  await answer("buy");
  expect(asked.slice(4)).toEqual(["drink low", "sit low"]);
});

test("of two taps the last one goes first, and the clips ahead wait for it", async () => {
  const { line, asked, answer } = slowLine();
  void line.loadTapped("go");
  void line.loadTapped("come");
  void line.load("eat");
  expect(asked).toEqual(["go high", "come high"]);
  await answer("go");
  expect(asked).toHaveLength(2);
  await answer("come");
  expect(asked.slice(2)).toEqual(["eat low"]);
});

test("a clip that failed is asked for again by the next load, and lets the others go on", async () => {
  const { line, asked, answer } = slowLine();
  const tap = line.loadTapped("go");
  void line.load("come");
  await answer("go", false);
  await tap;
  expect(line.isLoading("go")).toBe(false);
  void line.load("go");
  expect(asked).toEqual(["go high", "come low", "go low"]);
});

test("a clip that came but does not play loads again once it is forgotten, and one on its way loads once", async () => {
  const { line, asked, answer } = slowLine();
  void line.load("go");
  line.forget("go");
  void line.load("go");
  expect(asked).toEqual(["go low"]);
  await answer("go");
  void line.load("go");
  expect(asked).toEqual(["go low"]);
  line.forget("go");
  void line.loadTapped("go");
  expect(asked).toEqual(["go low", "go high"]);
});

/** A line on which each clip comes only when the test says so. */
function slowLine() {
  const asked: string[] = [];
  const answers = new Map<string, (isThere: boolean) => void>();
  const line = createClipLine((url, priority) => {
    asked.push(`${url} ${priority}`);
    return new Promise((resolve) => answers.set(url, resolve));
  });
  return {
    line,
    asked,
    async answer(url: string, isThere = true) {
      answers.get(url)?.(isThere);
      await steps();
    },
  };
}

/** Enough steps for everything that waits only for an answer that is there. */
async function steps(): Promise<void> {
  for (let step = 0; step < 10; step += 1) await Promise.resolve();
}
