import { createHash } from "node:crypto";
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vitest/config";

/**
 * Prepares the packages again before the first test when any file imports something else than before. Vite keeps
 * the prepared packages until the lockfile, a setting or the name of a plugin changes. A package that was installed
 * before and is reached for the first time changes none of them, so Vite met it in the middle of a run, reloaded
 * the page, and the tests on it failed once. The name of this plugin therefore stands for all imports of all files.
 */
export function importGraph(root: string): Plugin {
  const files = globSync(sources, { cwd: root, exclude: (path) => skipped.test(path) }).toSorted();
  const graph = createHash("sha256");
  for (const file of files) {
    const imports = importsIn(readFileSync(join(root, file), "utf8"));
    if (imports.length > 0) graph.update(JSON.stringify([file, ...imports]));
  }
  return { name: `import-graph:${graph.digest("hex").slice(0, 16)}` };
}

/** What a source text imports, packages and files, each once and in the order of the alphabet. */
export function importsIn(source: string): readonly string[] {
  const names = [...source.matchAll(importOf)].map(([, name]) => name ?? "");
  return [...new Set(names)].toSorted();
}

const importOf = /\b(?:from|import)\s*\(?\s*["']([@.\w][^\s"']*)["']/g;
const sources = [
  "apps/*/{src,tests}/**/*.{ts,tsx}",
  "packages/**/*.{ts,tsx}",
  "tests/**/*.{ts,tsx}",
];
const skipped = /(?:^|\/)(?:node_modules|\.output|dist)(?:\/|$)/;
