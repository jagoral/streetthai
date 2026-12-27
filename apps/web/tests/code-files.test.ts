import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { neededLater, type ModuleLinks } from "../src/code-files.ts";

test("only what a later file needs, itself or through another module, is taken out of the start", () => {
  const app = modules({
    entry: { imports: ["router", "react"], isEntry: true },
    router: { imports: ["list", "button"], later: ["page"] },
    list: {},
    button: { imports: ["words", "react"] },
    words: {},
    react: {},
    page: { imports: ["button", "own"], later: ["sheet"] },
    own: {},
    sheet: {},
  });
  for (const some of ["entry", "words", "sheet"]) {
    expect([...neededLater(some, app)].toSorted()).toEqual(["button", "react", "words"]);
  }
});

describe("in the built app", () => {
  const assets = join(import.meta.dirname, "../.output/public/assets");
  const codes = new Map(
    readdirSync(assets)
      .filter((file) => file.endsWith(".js"))
      .map((file) => [file, readFileSync(join(assets, file), "utf8")] as const),
  );
  const importsOfFile = (file: string) =>
    [...(codes.get(file) ?? "").matchAll(/(?:from|import)\s*["'`]\.\/([^"'`]+\.js)["'`]/g)].map(
      ([, imported = ""]) => imported,
    );
  const naming = (named: string) =>
    [...codes.keys()].filter((file) => importsOfFile(file).includes(named));
  const only = (words: string) => {
    const found = [...codes].filter(([, code]) => code.includes(words)).map(([file]) => file);
    expect(found).toHaveLength(1);
    return found[0] ?? "";
  };
  const start = [...codes.keys()].filter((file) => file.startsWith("index-"));
  const libraries = only("Minified React error #");
  const content = only('"holdsFirstConversation":true');

  test("no file names the start file or the list of all phrases, so a content release changes few files", () => {
    expect(start).toHaveLength(1);
    expect(naming(start[0] ?? "")).toEqual([]);
    expect(naming(content)).toEqual(start);
  });

  test("the libraries name no file of the app, so a release leaves them as they are", () => {
    const named = importsOfFile(libraries);
    expect(named.flatMap((file) => importsOfFile(file))).toEqual([]);
    expect(named.every((file) => (codes.get(file) ?? "").length < 2_000)).toBe(true);
  });
});

interface Imports {
  readonly imports?: readonly string[];
  readonly later?: readonly string[];
  readonly isEntry?: boolean;
}

/** Reads a small app as the bundler tells of it. */
function modules(app: Readonly<Record<string, Imports>>): (id: string) => ModuleLinks | null {
  const using = (id: string, kind: "imports" | "later") =>
    Object.keys(app).filter((other) => app[other]?.[kind]?.includes(id));
  return (id) => {
    const own = app[id];
    if (own === undefined) return null;
    return {
      isEntry: own.isEntry ?? false,
      importedIds: own.imports ?? [],
      dynamicallyImportedIds: own.later ?? [],
      importers: using(id, "imports"),
      dynamicImporters: using(id, "later"),
    };
  };
}
