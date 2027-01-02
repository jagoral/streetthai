import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The HTML of `/` has a script that asks for the code of the landing page and one that asks for the code of *Today*, and
 * only one of them runs. A file that both name is for everybody, so the head asks for it once. Call it after both.
 */
export function preloadShared(publicDir: string): void {
  const page = join(publicDir, "index.html");
  writeFileSync(page, withSharedInHead(readFileSync(page, "utf8")));
}

export function withSharedInHead(html: string): string {
  const lists = [...html.matchAll(askedFiles)].map(([, files = ""]) => files.split(","));
  const [first, second] = lists;
  const end = html.indexOf("</head>");
  if (first === undefined || second === undefined || lists.length > 2 || end < 0)
    throw new SharedFileError();
  const shared = first.filter((file) => second.includes(file));
  const links = shared.map(
    (file) => `<link rel="modulepreload" href="/assets/${file.slice(1, -1)}"/>`,
  );
  const own = (files: string) =>
    files
      .split(",")
      .filter((file) => !shared.includes(file))
      .join(",");
  const rest = html
    .slice(end)
    .replace(askedFiles, (script, files: string) => script.replace(files, own(files)));
  return `${html.slice(0, end)}${links.join("")}${rest}`;
}

const askedFiles = /\[((?:"[^"\]]+\.js",?)+)\]\.forEach\(function\(f\)\{var l=/g;

/** Thrown when the build has changed so that the page of `/` no longer asks for two lists of files. */
class SharedFileError extends Error {
  constructor() {
    super("The page of / has not two lists of files to ask for");
    this.name = "SharedFileError";
  }
}
