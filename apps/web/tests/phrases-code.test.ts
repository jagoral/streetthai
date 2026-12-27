import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { believableAnswers } from "../src/features/answer-drill/believable-answers.ts";

const publicDir = join(import.meta.dirname, "../.output/public");
const questionMaker = believableAnswers["long-time-no-see"]?.[1] ?? "";
const stepPlayer = "@max-[172px]:px-0.5";

test.each(["phrases", "topics/greetings"])(
  "%s loads neither the questions of Listen to answers nor the step player before it can be used",
  (route) => {
    const code = codeBeforeUse(route);
    expect([questionMaker, stepPlayer].filter((sign) => code.includes(sign))).toEqual([]);
  },
);

test("the pages of the exercise and of a Build-up have that code", () => {
  expect(questionMaker).not.toBe("");
  expect(codeBeforeUse("answers")).toContain(questionMaker);
  expect(codeBeforeUse("phrases/build/speak")).toContain(stepPlayer);
});

/** The code files that a built page names, which the browser loads before the page can be used. */
function codeBeforeUse(route: string): string {
  const page = readFileSync(join(publicDir, route, "index.html"), "utf8");
  const files = new Set(page.match(/assets\/[\w-]+\.js/g));
  return [...files].map((file) => readFileSync(join(publicDir, file), "utf8")).join("\n");
}
