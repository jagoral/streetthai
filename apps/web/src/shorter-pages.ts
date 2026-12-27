import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { createContext, runInContext } from "node:vm";

/**
 * Takes out of every built page what the router writes into it and the app never reads. TanStack Start adds
 * `plans` after this step, which no phone stores.
 */
export function shortenPages(publicDir: string): void {
  const files = readdirSync(publicDir, { recursive: true, encoding: "utf8" });
  for (const file of files.filter(
    (name) => name.endsWith(".html") && !name.startsWith("ear-test") && !name.startsWith("word-pictures"),
  )) {
    const path = join(publicDir, file);
    writeFileSync(path, shorterPage(readFileSync(path, "utf8"), file));
  }
}

/**
 * The page without two repeats in the data of the router. The code files stand there and as links in the head,
 * and the router reads its list only to draw the same links. Each object has a number, `$R[7]=`, which only an
 * object that stands in two places needs. The build stops unless the data of the shorter page makes the same
 * objects for the router, except for those lists.
 */
export function shorterPage(html: string, name: string): string {
  const linked = new Set([...html.matchAll(codeLink)].map(([, address]) => address));
  let lists = 0;
  const withoutLists = html.replace(routerData, (data) =>
    data.replace(codeList, (_, key: string, list: string) => {
      lists += 1;
      for (const [, address] of list.matchAll(quoted)) {
        if (!linked.has(address)) throw new PageError(`${name} has no link to ${address}`);
      }
      return `${key}[]`;
    }),
  );
  if (lists === 0) throw new PageError(`${name} has no list of its code files`);
  const uses = new Map<string, number>();
  for (const [data] of withoutLists.matchAll(routerData)) {
    for (const [number] of data.matchAll(objectNumber)) {
      uses.set(number, (uses.get(number) ?? 0) + 1);
    }
  }
  const shorter = withoutLists.replace(routerData, (data) =>
    data.replace(numbered, (given, number: string) => (uses.get(number) === 1 ? "" : given)),
  );
  for (const [script] of html.replace(routerData, "").matchAll(anyScript)) {
    if (script.includes("$R")) throw new PageError(`${name} uses the numbers in another script`);
  }
  if (!isDeepStrictEqual(dataOf(shorter, name), dataOf(html, name))) {
    throw new PageError(`${name} would give the router other data`);
  }
  return shorter;
}

/** Runs the data as a browser does, and gives what the router reads, with every list of code files empty. */
function dataOf(html: string, name: string): RouterData {
  const parts = [...html.matchAll(routerData)].map(([, part]) => part);
  try {
    return runInContext(`${parts.join(";")};${readRouterData}`, browser);
  } catch (error) {
    throw new PageError(`${name} has data that does not run: ${String(error)}`);
  }
}

type RouterData = Readonly<Record<string, object>>;

const browser = createContext({
  document: { currentScript: { previousElementSibling: null, remove: () => undefined } },
});
runInContext("self = globalThis", browser);

const readRouterData = `
  for (const route of Object.values($_TSR.router.manifest.routes)) if (route.preloads) route.preloads = [];
  $_TSR.router`;

/** A page with much data has several of these, and one can use an object of another. */
const routerData = /<script data-tsr-stream-part="">(.*?)<\/script>/gs;
const anyScript = /<script\b.*?<\/script>/gs;
const codeLink = /<link rel="modulepreload" href="([^"]+)"/g;
const codeList = /(preloads:(?:\$R\[\d+\]=)?)\[([^\]]*)\]/g;
const quoted = /"([^"]+)"/g;
const objectNumber = /\$R\[\d+\]/g;
/** Never the first one, `$R=>$R[0]={`: without its number the object would be the body of the function. */
const numbered = /(?<!=>)(\$R\[\d+\])=(?=[[{])/g;

class PageError extends Error {
  constructor(problem: string) {
    super(`The page ${problem}`);
    this.name = "PageError";
  }
}
