import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** Takes out of every built page what the router writes into it and the app never reads. */
export function shortenPages(publicDir: string): void {
  const files = readdirSync(publicDir, { recursive: true, encoding: "utf8" });
  for (const file of files.filter((name) => name.endsWith(".html"))) {
    const path = join(publicDir, file);
    writeFileSync(path, shorterPage(readFileSync(path, "utf8"), file));
  }
}

/**
 * The page without two repeats in the data of the router. The code files stand there and as links in the head,
 * and the router reads its list only to draw the same links. Each object has a number, `$R[7]=`, which only an
 * object that stands in two places needs.
 */
export function shorterPage(html: string, name: string): string {
  const [whole, start, data, end] = routerData.exec(html) ?? [];
  if (whole === undefined || start === undefined || data === undefined || end === undefined) {
    throw new PageError(`${name} has no data of the router`);
  }
  const linked = new Set([...html.matchAll(codeLink)].map(([, address]) => address));
  let lists = 0;
  const withoutLists = data.replace(codeList, (_, key: string, list: string) => {
    lists += 1;
    for (const [, address] of list.matchAll(quoted)) {
      if (!linked.has(address)) throw new PageError(`${name} has no link to ${address}`);
    }
    return `${key}[]`;
  });
  if (lists === 0) throw new PageError(`${name} has no list of its code files`);
  const uses = new Map<string, number>();
  for (const [number] of withoutLists.matchAll(objectNumber)) {
    uses.set(number, (uses.get(number) ?? 0) + 1);
  }
  const shorter = withoutLists.replace(numbered, (given, number: string) =>
    uses.get(number) === 1 ? "" : given,
  );
  return html.replace(whole, () => `${start}${shorter}${end}`);
}

const routerData = /(<script data-tsr-stream-part="">)(.*?)(<\/script>)/s;
const codeLink = /<link rel="modulepreload" href="([^"]+)"/g;
const codeList = /(preloads:(?:\$R\[\d+\]=)?)\[([^\]]*)\]/g;
const quoted = /"([^"]+)"/g;
const objectNumber = /\$R\[\d+\]/g;
const numbered = /(\$R\[\d+\])=(?=[[{])/g;

class PageError extends Error {
  constructor(problem: string) {
    super(`The page ${problem}`);
    this.name = "PageError";
  }
}
