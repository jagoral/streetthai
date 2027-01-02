import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { where } from "./features/three-places/where.ts";
import { importedFile, preloadScript } from "./preload-landing.ts";

/**
 * Has the built page of *Today* ask for its code, the engine of the talks and their lines, which the app would ask for one
 * after the other. Somebody quite new sees a page that needs none of them, so for them the app asks later.
 */
export function preloadToday(publicDir: string): void {
  const page = join(publicDir, where.today, "index.html");
  const assets = join(publicDir, "assets");
  const names = readdirSync(assets);
  const first = filesOfToday.flatMap(({ file, count }) => {
    const found = names.filter((name) => file.test(name));
    if (found.length !== count) throw new TodayFileError(`${count} of ${file}`);
    return found;
  });
  const codeOf = (name: string) => readFileSync(join(assets, name), "utf8");
  writeFileSync(page, withTodayPreload(readFileSync(page, "utf8"), first, codeOf));
}

/** The page with a script in front of *Today* that asks for `first`, and for all that they need and the page does not name. */
export function withTodayPreload(
  html: string,
  first: readonly string[],
  codeOf: (name: string) => string,
): string {
  const later = new Set<string>();
  const waiting = [...first];
  for (let name = waiting.shift(); name !== undefined; name = waiting.shift()) {
    if (later.has(name) || html.includes(`href="/assets/${name}"`)) continue;
    later.add(name);
    waiting.push(...[...codeOf(name).matchAll(importedFile)].flatMap(([, needed]) => needed ?? []));
  }
  const at = html.search(todayInHtml);
  if (at < 0) throw new TodayFileError("the page of Today in the HTML");
  return `${html.slice(0, at)}${preloadScript('document.scene&&!("landing"in document.documentElement.dataset)', [...later])}${html.slice(at)}`;
}

/** The lines and the code that reads them have the same name. */
const filesOfToday = [
  { file: /^today-open-.+\.js$/, count: 1 },
  { file: /^daily-talk-.+\.js$/, count: 1 },
  { file: /^talk-lines-.+\.js$/, count: 2 },
  { file: /^lists-.+\.js$/, count: 1 },
];
const todayInHtml = /<main data-slot="today"/;

/** Thrown when the build has changed so that *Today* would wait longer for its words. */
class TodayFileError extends Error {
  constructor(missing: string) {
    super(`The build has not ${missing}`);
    this.name = "TodayFileError";
  }
}
