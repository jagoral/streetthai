import { globSync, readFileSync, statSync } from "node:fs";
import { dirname, join, posix, relative } from "node:path";
import { isPackPath } from "./pack-address.ts";

/**
 * The browser test files that can read the committed packs, by their path from `root`. The whole library map takes
 * the place of only those packs (`tools/library-size/fill-library.ts`), so every other file does the same there as
 * in the normal run. An import that leads to no file counts as one of the packs, so a file is never left out by
 * mistake.
 */
export function packReaders(root: string): readonly string[] {
  const reads = new Map<string, readonly string[]>();
  const nextTo = (file: string) => {
    const known = reads.get(file);
    if (known !== undefined) return known;
    const next = importsAtRun(readFileSync(join(root, file), "utf8")).flatMap(
      (name) => fileOf(root, file, name) ?? [],
    );
    reads.set(file, next);
    return next;
  };
  return browserTestsIn(root).filter((test) => {
    const met = new Set([test]);
    for (const file of met) {
      if (file === unknown || isPackPath(file)) return true;
      if (isSource.test(file)) for (const next of nextTo(file)) met.add(next);
    }
    return false;
  });
}

/**
 * What runs with the whole library map: `readers`, after it said how many they are. A list that is too short means
 * that `packReaders` no longer sees the packs, and a run of almost nothing would be green.
 */
export function chosen(readers: readonly string[], fewest = fewestReaders): string[] {
  if (readers.length < fewest) throw new TooFewReadersError(readers.length, fewest);
  console.log(`${readers.length} browser test files can read the packs and run with every phrase.`);
  return [...readers];
}

/** Thrown when fewer files read the packs than there were on purpose. */
export class TooFewReadersError extends Error {
  constructor(count: number, fewest: number) {
    super(
      `Only ${count} browser test files seem to read the packs, and at least ${fewest} should. If some left on purpose, lower fewestReaders.`,
    );
    this.name = "TooFewReadersError";
  }
}

/** The files of the Vitest `browser` project. */
export const browserTests = ["**/*.test.tsx", "**/*.browser.test.ts"];

/** What a source text imports when it runs. An import of types alone is gone by then. */
export function importsAtRun(source: string): readonly string[] {
  const code = source.replaceAll(typeImport, "");
  const names = [...code.matchAll(importOf)]
    .map(([, name]) => name ?? "")
    .filter((name) => isName.test(name));
  return globImport.test(code) ? [...names, unknown] : names;
}

const unknown = "an import that leads to no file";
/** There were 23 on 27 December 2026. */
const fewestReaders = 20;
const isSource = /\.[cm]?[jt]sx?$/;
/** The name of a file or a module. Text of the app, as in `from "Another country"`, is none. */
const isName = /^(?:[./].*|[\w@#~]\S*)$/;
/** A package from outside, such as `react-dom/client`, `@base-ui/react` or `node:path`. Any other name is an alias. */
const isOutside = /^(?:node:)?(?:@[a-z\d][\w.-]*\/)?[a-z\d][\w.-]*(?:\/[^:]*)?$/i;
const typeImport =
  /\b(?:import|export)\s+type\s+(?:\{[^}]*\}|\*(?:\s+as\s+\w+)?|\w+)\s+from\s*["'][^"'\n]+["']/g;
const importOf = /\b(?:from|import)\s*\(?\s*["'`]([^"'`\n]+)["'`]/g;
const globImport = /import\.meta\.glob|\bimport\s*\(\s*(?!["'`])/;

function browserTestsIn(root: string): readonly string[] {
  return globSync(browserTests, { cwd: root, exclude: isSkipped }).toSorted();
}

function isSkipped(path: string): boolean {
  return /(?:^|\/)(?:node_modules|\.[^/]+|dist)(?:\/|$)/.test(path);
}

/** The file behind an import, or nothing for a package from outside, which cannot know the packs. */
function fileOf(root: string, from: string, name: string): string | undefined {
  const path = name.replace(/\?.*$/, "");
  if (path === unknown) return unknown;
  if (path.startsWith(".")) return existing(root, posix.join(dirname(from), path));
  if (!path.startsWith("@streetthai/")) return isOutside.test(path) ? undefined : unknown;
  const [, folder = "", ...rest] = path.split("/");
  const manifest = join(root, "packages", folder, "package.json");
  if (!isFile(manifest)) return unknown;
  const { exports } = JSON.parse(readFileSync(manifest, "utf8"));
  const entry: unknown = exports?.[[".", ...rest].join("/")];
  if (typeof entry !== "string") return unknown;
  return existing(root, relative(root, join(root, "packages", folder, entry)));
}

function existing(root: string, file: string): string {
  return isFile(join(root, file)) ? file : unknown;
}

function isFile(path: string): boolean {
  return statSync(path, { throwIfNoEntry: false })?.isFile() ?? false;
}
