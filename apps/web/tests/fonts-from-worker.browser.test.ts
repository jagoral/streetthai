import { expect, onTestFinished, test } from "vitest";
import { askWorkerForLostFonts } from "../src/lib/fonts-from-worker.ts";

/** A page with a stylesheet whose font cannot be loaded, and one without a font. */
async function pageWithLostFont(isInCharge: () => boolean) {
  const family = `lost-${(count += 1)}`;
  const sheets = [
    `@font-face { font-family: "${family}"; src: url("${location.origin}/no-such-font-${count}.woff2"); }`,
    "p { color: inherit; }",
  ].map((css) => URL.createObjectURL(new Blob([css], { type: "text/css" })));
  const links = await Promise.all(sheets.map(addSheet));
  askWorkerForLostFonts({ isInCharge });
  const text = document.body.appendChild(document.createElement("p"));
  text.style.fontFamily = family;
  onTestFinished(() => {
    text.remove();
    for (const href of sheets) for (const link of linksTo(href)) link.remove();
  });
  const faces = () => [...document.fonts].filter((face) => face.family.includes(family));
  return {
    links,
    faces,
    /** Words that need the font stand there from now on. */
    write: () => (text.textContent = "kâ"),
    counts: () => sheets.map((href) => linksTo(href).length),
  };
}

let count = 0;

function linksTo(href: string): readonly HTMLLinkElement[] {
  return [...document.querySelectorAll("link")].filter((link) => link.href === href);
}

function addSheet(href: string): Promise<HTMLLinkElement> {
  const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href });
  return new Promise((resolve, reject) => {
    link.addEventListener("load", () => resolve(link), { once: true });
    link.addEventListener("error", reject, { once: true });
    document.head.append(link);
  });
}

test("a font that the page cannot load is asked for once more, with the stylesheet that names it", async () => {
  const { links, faces, write, counts } = await pageWithLostFont(() => true);
  expect(counts()).toEqual([1, 1]);
  write();
  await expect.poll(counts).toEqual([2, 1]);
  expect(links[0]?.nextElementSibling).toBe(linksTo(links[0]?.href ?? "")[1]);
  await expect.poll(() => faces().map(({ status }) => status)).toEqual(["error", "error"]);
  expect(counts(), "a font that stays lost is not asked for again and again").toEqual([2, 1]);
});

test("without a worker that has the fonts nothing is loaded again", async () => {
  const { faces, write, counts } = await pageWithLostFont(() => false);
  write();
  await expect.poll(() => faces().map(({ status }) => status)).toEqual(["error"]);
  expect(counts()).toEqual([1, 1]);
});
