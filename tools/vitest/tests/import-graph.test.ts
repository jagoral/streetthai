import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { importGraph, importsIn } from "../import-graph.ts";

test("every way to import something is found, and a sentence is not", () => {
  const source = `
    import { flushSync } from "react-dom";
    import type { Tone } from "@streetthai/ui";
    import "side-effect/styles";
    export { z } from 'zod/mini';
    const later = () => import("rxdb/plugins/storage-dexie");
    import { own } from "./own.ts";
    const title = \`from "Another country"\`;
  `;
  expect(importsIn(source)).toEqual([
    "./own.ts",
    "@streetthai/ui",
    "react-dom",
    "rxdb/plugins/storage-dexie",
    "side-effect/styles",
    "zod/mini",
  ]);
});

test("the name changes when a file reaches another one or a new package, and stays for other changes", () => {
  const root = mkdtempSync(join(tmpdir(), "import-graph-"));
  onTestFinished(() => rmSync(root, { recursive: true }));
  const nameWith = (file: string, text: string) => {
    const path = join(root, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
    return importGraph(root).name;
  };
  const page = "apps/web/src/page.tsx";
  nameWith("apps/web/src/unused.ts", 'import { flushSync } from "react-dom";');
  const first = nameWith(page, 'import { useState } from "react";');
  expect(nameWith(page, 'import { useState } from "react";\nexport const state = useState;')).toBe(
    first,
  );
  const reached = nameWith(page, 'import { useState } from "react";\nimport "./unused.ts";');
  expect(reached).not.toBe(first);
  const added = nameWith(page, 'import { useState } from "react";\nimport { z } from "zod";');
  expect(new Set([first, reached, added]).size).toBe(3);
  expect(nameWith("packages/ui/node_modules/other/index.ts", 'import "left-out";')).toBe(added);
});
