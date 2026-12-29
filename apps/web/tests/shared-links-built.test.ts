import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { sharedLinks, sharePicture } from "../src/shared-links.ts";

const publicDir = join(import.meta.dirname, "../.output/public");
const built = (file: string) => readFileSync(join(publicDir, file), "utf8");
const links = sharedLinks(createContentCatalog("internal", committedLibrary));

test("every built page of a shared link says its title, text and picture once", () => {
  const problems = links.flatMap(({ route }) => {
    const page = built(join(route, "index.html"));
    return ["og:title", "og:description", "og:image"]
      .filter((name) => page.split(`<meta property="${name}" `).length !== 2)
      .map((name) => `${route}: ${name}`);
  });
  expect(problems).toEqual([]);
});

test("the landing page and Food show the words of their shared link", () => {
  const missing = links.slice(0, 2).flatMap(({ route, title, text }) => {
    const [, page = ""] = built(join(route, "index.html")).split("</head>");
    const body = page.replace(/<!--.*?-->|<[^>]*>/g, "");
    return [title, ...text.split(/(?<=\.) /)].filter((sentence) => !body.includes(sentence));
  });
  expect(missing).toEqual([]);
});

test("the phone does not store the picture of a shared link", () => {
  expect(built("sw.js")).not.toContain(sharePicture.file);
});
