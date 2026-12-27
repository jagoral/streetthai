import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { isPackAddress } from "../pack-address.ts";
import { TooFewReadersError, chosen, importsAtRun, packReaders } from "../pack-readers.ts";

const packages = {
  "packages/content/package.json": '{"exports":{".":"./index.ts","./committed":"./committed.ts"}}',
  "packages/content/index.ts":
    'export type { Entry } from "./lib/packs.ts";\nexport const one = 1;',
  "packages/content/committed.ts": 'export { library } from "./lib/packs.ts";',
  "packages/content/lib/packs.ts": "export const library = [];",
  "src/content/index.json": "{}",
  "src/content/fixtures/frozen.json": "{}",
};

test("a test that reaches the packs over any number of files is found, and one that does not is left out", () => {
  const found = readersAmong({
    "tests/straight.test.tsx": 'import { library } from "@streetthai/content/committed";',
    "tests/over-helpers.test.tsx": 'import { helper } from "./helper.ts";',
    "tests/helper.ts": 'export { helper } from "./deeper.ts";\nimport "./helper.ts";',
    "tests/deeper.ts": 'export const helper = () => import("@streetthai/content/committed");',
    "tests/json.browser.test.ts":
      'import index from "../src/content/index.json" with { type: "json" };',
    "tests/types.test.tsx": 'import type { library } from "@streetthai/content/committed";',
    "tests/frozen.test.tsx":
      'import { one } from "@streetthai/content";\nimport frozen from "../src/content/fixtures/frozen.json";',
    "tests/nothing.test.tsx": 'import { expect } from "vitest";',
  });
  expect(found).toEqual([
    "tests/json.browser.test.ts",
    "tests/over-helpers.test.tsx",
    "tests/straight.test.tsx",
  ]);
});

test.each([
  ["a file that is not there", 'import { a } from "./gone.ts";'],
  ["a package of ours that is not there", 'import { a } from "@streetthai/gone";'],
  ["an entry that its package does not name", 'import { a } from "@streetthai/content/secret";'],
  ["an address that is only known later", "const a = (name) => import(name);"],
  ["an address with a part that is only known later", "const a = (id) => import(`./${id}.ts`);"],
  ["a name that stands for a folder", 'import { a } from "@/a.ts";'],
  ["an address from the root of the server", 'import { a } from "/src/content/index.json";'],
  ["a module that a plugin makes", 'import { a } from "virtual:packs";'],
  ["many files at once", 'const all = import.meta.glob("./*.ts");'],
])("a test that imports %s runs with every phrase, to be safe", (_, source) => {
  expect(readersAmong({ "tests/unsure.test.tsx": source })).toEqual(["tests/unsure.test.tsx"]);
});

test("an import of types is gone when the code runs, and one beside it stays", () => {
  const source = `
    import type { A } from "./a.ts";
    export type * from "./b.ts";
    export type C = string;
    import { type D, d } from "./d.ts";
    import "./e.ts";
    const text = \`Greetings from "Another country"\`;
  `;
  expect(importsAtRun(source)).toEqual(["./d.ts", "./e.ts"]);
});

test("a list that is empty or too short is an error, and never a green run of nothing", () => {
  expect(() => chosen([])).toThrow(TooFewReadersError);
  expect(() => chosen(["one", "two"], 3)).toThrow("Only 2 browser test files");
  expect(chosen(["one", "two"], 2)).toEqual(["one", "two"]);
});

test("packages from outside cannot know the packs", () => {
  const source = [
    "react",
    "react-dom/client",
    "@base-ui/react/dialog",
    "node:path",
    "vitest/browser",
  ]
    .map((name) => `import "${name}";`)
    .join("\n");
  expect(readersAmong({ "tests/outside.test.tsx": source })).toEqual([]);
});

test("in this repository the tests of dishes and Topics read the packs, and those of saved phrases do not", () => {
  const readers = packReaders(join(import.meta.dirname, "../../.."));
  expect(chosen(readers)).toEqual(
    expect.arrayContaining(["apps/web/tests/food.test.tsx", "apps/web/tests/topics.test.tsx"]),
  );
  expect(readers).not.toContain("apps/web/tests/saved.test.tsx");
});

test("the browser's address of a pack is known, and that of a frozen copy is not one", () => {
  expect(isPackAddress("http://localhost:63315/packages/content/lib/packs.ts?t=1")).toBe(true);
  expect(
    isPackAddress(
      "http://localhost:63315/@fs/home/me/streetthai/src/content/packs/greetings.json?import",
    ),
  ).toBe(true);
  expect(isPackAddress("http://localhost:63315/src/content/lists.json?import")).toBe(true);
  expect(
    isPackAddress("http://localhost:63315/src/content/fixtures/frozen-library.json?import"),
  ).toBe(false);
  expect(isPackAddress("http://localhost:63315/packages/content/lib/loader.ts")).toBe(false);
});

function readersAmong(files: Readonly<Record<string, string>>): readonly string[] {
  const root = mkdtempSync(join(tmpdir(), "pack-readers-"));
  onTestFinished(() => rmSync(root, { recursive: true }));
  for (const [file, text] of Object.entries({ ...packages, ...files })) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  }
  return packReaders(root);
}
