import { createHash, randomUUID } from "node:crypto";
import { existsSync, globSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Plugin } from "vitest/config";

/**
 * Prepares the packages again before the first test when any file imports something else than before. Vite keeps
 * the prepared packages until the lockfile, a setting or the name of a plugin changes. A package that was installed
 * before and is reached for the first time changes none of them, so Vite met it in the middle of a run, reloaded
 * the page, and the tests on it failed once. The name of this plugin therefore stands for all imports of all files.
 *
 * The search for packages fails as a whole when one file has a syntax error or imports a package that is not
 * installed. Vite keeps the few packages that it has then, and the repaired file has the same imports. So a failed
 * search leaves a note, which is new each time and part of the name too.
 */
export function importGraph(root: string): Plugin {
  const files = globSync(sources, { cwd: root, exclude: (path) => skipped.test(path) }).toSorted();
  const graph = createHash("sha256");
  for (const file of files) {
    const imports = importsIn(readFileSync(join(root, file), "utf8"));
    if (imports.length > 0) graph.update(JSON.stringify([file, ...imports]));
  }
  const note = join(root, "node_modules/.vite/failed-package-search");
  if (existsSync(note)) graph.update(readFileSync(note));
  return {
    name: `import-graph:${graph.digest("hex").slice(0, 16)}`,
    configResolved({ logger }) {
      const logError = logger.error;
      logger.error = (message, options) => {
        if (message.includes(failedSearch)) {
          mkdirSync(dirname(note), { recursive: true });
          writeFileSync(note, randomUUID());
        }
        logError(message, options);
      };
    },
  };
}

/** What a source text imports, packages and files, each once and in the order of the alphabet. */
export function importsIn(source: string): readonly string[] {
  const names = [...source.matchAll(importOf)].map(([, name]) => name ?? "");
  return [...new Set(names)].toSorted();
}

// PLATFORM: vite@8.3.8 tells of a failed search only in this message.
const failedSearch = "Failed to run dependency scan";
const importOf = /\b(?:from|import)\s*\(?\s*["']([@.\w][^\s"']*)["']/g;
const sources = [
  "apps/*/{src,tests}/**/*.{ts,tsx}",
  "packages/**/*.{ts,tsx}",
  "tests/**/*.{ts,tsx}",
];
const skipped = /(?:^|\/)(?:node_modules|\.output|dist)(?:\/|$)/;
