import { createElement } from "react";
import { expect, test } from "vitest";
import { createLandingCode } from "../src/features/landing/landing-code.ts";
import type { LandingHere } from "../src/features/landing/landing-here.tsx";
import { withLandingPreload } from "../src/preload-landing.ts";

const page =
  '<head><link rel="modulepreload" href="/assets/app.js"/></head><body><script>delete d.landing;more()</script><div data-first="home"></div><div data-first="landing"></div></body>';
const code =
  'import{a}from"./app.js";import{b}from"./part.js";import"./part.js";import("./later.js")';

const Page: typeof LandingHere = () => createElement("main");

interface FakeLink {
  readonly href: string;
}

/** The files that the page asks for once its marks ran, with or without the mark of the landing page. */
function askedBy(html: string, dataset: Readonly<Record<string, string>>): readonly string[] {
  const [, script = ""] = html.match(/<script>(if\("landing" in .*?)<\/script>/) ?? [];
  const asked: string[] = [];
  const fakeDocument = {
    documentElement: { dataset },
    createElement: () => ({}),
    head: { append: ({ href }: FakeLink) => asked.push(href) },
    currentScript: { remove: () => undefined },
  };
  new Function("document", script)(fakeDocument);
  return asked;
}

test("only a page that shows the landing page asks for its code, and for each file that it needs and the page does not name", () => {
  const html = withLandingPreload(page, "landing-here-1.js", code);
  expect(askedBy(html, { landing: "" })).toEqual(["/assets/landing-here-1.js", "/assets/part.js"]);
  expect(askedBy(html, { landing: "wait" })).toHaveLength(2);
  expect(askedBy(html, {})).toEqual([]);
});

test("it asks after the marks ran, and before the pages that they choose from", () => {
  const html = withLandingPreload(page, "landing-here-1.js", code);
  const order = ["delete d.landing", 'if("landing" in', 'data-first="home"'].map((part) =>
    html.indexOf(part),
  );
  expect(order).toEqual(order.toSorted((one, other) => one - other));
  expect(order).not.toContain(-1);
});

test("a build whose page has no landing page fails", () => {
  expect(() => withLandingPreload("<body></body>", "landing-here-1.js", code)).toThrow(
    "the landing page in the HTML",
  );
});

test("the code of the landing page loads once, tells who waits for it, and is asked for again after a failure", async () => {
  let asked = 0;
  const landing = createLandingCode(async () => {
    asked++;
    if (asked === 1) throw new Error("offline");
    return Page;
  });
  let told = 0;
  landing.subscribe(() => told++);
  await expect(landing.load()).rejects.toThrow("offline");
  expect(landing.read()).toBeUndefined();
  await landing.load();
  await landing.load();
  expect(landing.read()).toBe(Page);
  expect([asked, told]).toEqual([2, 1]);
});
