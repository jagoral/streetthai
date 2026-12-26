import { politeWords } from "@streetthai/content";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { prerenderedRoutes } from "../vite.config.ts";

const publicDir = join(import.meta.dirname, "../.output/public");
const sayings = [
  politeWords.male.syllable.soundSpelling,
  politeWords.male.thai,
  'aria-label="Polite word"',
];

/** The sentences that name both words. */
const bothWords =
  /Men usually say.*?women usually say.*?<\/span>|Men end a line with kráp, women with kâ|<span[^>]*>kráp<\/span>(?:<!-- -->| |or)+<span[^>]*>kâ<\/span>/gs;

test("every page hides the Learner's words from somebody who says kâ until the app runs", () => {
  const bare = prerenderedRoutes.flatMap((route) => {
    const html = learnersWords(bodyOf(route)).replace(bothWords, "");
    const said = sayings.filter((saying) => html.includes(saying));
    return said.length === 0 ? [] : [`${route}: ${said.join(", ")}`];
  });
  expect(bare).toEqual([]);
});

function bodyOf(route: string): string {
  const path = join(publicDir, route, "index.html");
  if (!existsSync(path)) {
    throw new Error(`${path} is missing; run bun run check, which builds it first`);
  }
  const html = readFileSync(path, "utf8");
  return html.slice(html.indexOf("<body")).replace(/<script.*?<\/script>/gs, "");
}

/**
 * What is left of a page without the elements that `useVoiced` marks, without the landing page, whose HTML
 * holds a state for each word, and without the rows of what a vendor may say, whose voice is not the
 * Learner's.
 */
function learnersWords(html: string): string {
  const drop = { element: (element: HTMLRewriterTypes.Element) => void element.remove() };
  const unmarked = new HTMLRewriter().on("[data-voiced]", drop).transform(html);
  return new HTMLRewriter()
    .on('[data-speaker="local"], [data-slot="landing"]', drop)
    .transform(unmarked);
}
