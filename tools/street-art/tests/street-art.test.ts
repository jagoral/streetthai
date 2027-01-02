import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { mergeThemes, parseDrawing, type Shape } from "../both-themes.ts";
import { faultsOf } from "../check.ts";
import { allDrawings, type Drawing } from "../drawings.ts";
import { appDirectory, appFiles } from "../export.ts";

const themes = ["light", "dark"] as const;
const drawings = await allDrawings();

test("there is a drawing of every picture in each of its formats", () => {
  expect(countsByGroup(drawings.filter(({ over }) => over === undefined))).toEqual({
    ploy: 5,
    stall: 5,
    ride: 4,
    home: 4 + 2,
    visits: 3,
    trips: 4,
    profiles: 10 * 2,
    food: 9 * 2,
    days: 44 * 2,
    gecko: 4 * 5,
  });
});

test("everything that the story puts somewhere lies over a picture that is there, and is as large", () => {
  const things = drawings.filter(({ over }) => over !== undefined);
  expect(countsByGroup(things)).toEqual({
    ploy: 2,
    ride: 5 + 1,
    stall: 3 + 1,
    trips: 3,
    wall: 6 + 8 + 2 + 5,
  });
  const sizes = new Map(drawings.map(({ file, size }) => [file, `${size.width} x ${size.height}`]));
  const astray = things.filter(({ file, over = "" }) => sizes.get(file) !== sizes.get(over));
  expect(astray.map(({ file }) => file)).toEqual([]);
});

test("the app has the files that `bun tools/street-art/export.ts` writes, and no others", async () => {
  const files = await appFiles(drawings);
  const there = readdirSync(appDirectory);
  expect(there.toSorted()).toEqual([...files.keys()].toSorted());
  const isOld = (name: string) =>
    readFileSync(join(appDirectory, name), "utf8") !== files.get(name);
  expect(there.filter(isOld)).toEqual([]);
});

test("a file shows in each theme exactly what was drawn for that theme", () => {
  const wrong = drawings.flatMap(({ file, draw }) => {
    const merged = mergeThemes(draw("light"), draw("dark"));
    return themes
      .filter((theme) => {
        const shown = shownByBrowserIn(theme, parseDrawing(merged));
        return textOf(shown) !== textOf(parseDrawing(draw(theme)).shapes);
      })
      .map((theme) => `${file}, ${theme}`);
  });
  expect(wrong).toEqual([]);
});

test("every drawing keeps the rules", () => {
  expect(drawings.flatMap(faultsOf)).toEqual([]);
});

test("no cat has open and sleeping eyes over each other, which looks like a heavy lid", () => {
  const unseen = /<g data-part="asleep"[^>]* opacity="0">.*?<\/g>/g;
  const svgs = drawings.map(({ file, draw }) => ({
    file,
    svg: draw("light").replaceAll(unseen, ""),
  }));
  const awake = svgs.filter(({ svg }) => /<circle[^>]* r="2\.9"/.test(svg));
  const asleep = svgs.filter(({ svg }) => /M-12 ?-2C-10 1/.test(svg));
  expect(awake).not.toEqual([]);
  expect(asleep).not.toEqual([]);
  expect(awake.filter((one) => asleep.includes(one)).map(({ file }) => file)).toEqual([]);
});

test.each([
  ["a colour near a tone", `<rect fill="#2a7540"/>`, "#2a7540 looks like the high tone"],
  ["a clear colour near a tone", `<rect fill="#2a754080"/>`, "looks like the high tone"],
  ["a short colour near a tone", `<path stroke="#273"/>`, "#273 looks like the high tone"],
  ["a colour that it cannot measure", `<rect fill="rgb(42,117,64)"/>`, "is no colour in hex"],
  ["a word", `<text>soup</text>`, "text"],
  ["a shape that looks for another one", `<use href="#a"/>`, "use"],
  ["a broken number", `<path d="M0 NaN"/>`, "NaN"],
  ["an open group", `<g><path d="M0 0"/>`, "not closed"],
])("the check finds %s", (_name, shape, fault) => {
  const faults = faultsOf(drawn(`<svg viewBox="0 0 10 10">${shape}</svg>`));
  expect(faults.join("\n")).toContain(fault);
});

test("the check finds a picture without an evening, one with another shape, and one that is too large", () => {
  const same = `<svg viewBox="0 0 10 20"><path fill="#ffffff" d="M${Array.from({ length: 400 }, (_, x) => x * x)}"/></svg>`;
  const faults = faultsOf({ ...drawn(same), draw: () => same }).join("\n");
  expect(faults).toContain("the same in light and dark");
  expect(faults).toContain("has not the shape of 10 x 10");
  expect(faults).toContain("bytes compressed");
});

test("the check finds an evening that is drawn at another scale than the day", () => {
  const faults = faultsOf({
    ...drawn(""),
    draw: (theme) =>
      `<svg viewBox="0 0 ${theme === "light" ? "10 10" : "20 20"}"><path d="M0 0"/></svg>`,
  });
  expect(faults.join("\n")).toContain("the same viewBox");
});

test("shapes of both themes stand once, a colour that changes is a pair, and the other shapes know their theme", () => {
  const merged = mergeThemes(
    `<svg viewBox="0 0 9 9"><g data-part="lamp"><path fill="#aaaaaa" d="M0"/><circle r="1" fill="#cccccc"/></g></svg>`,
    `<svg viewBox="0 0 9 9"><g data-part="lamp"><path fill="#bbbbbb" d="M0"/></g><path fill="#dddddd" d="M2"/></svg>`,
  );
  expect(merged).toBe(
    '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="picture" viewBox="0 0 9 9"><g style="' +
      "--a:var(--street-day,#aaaaaa)var(--street-night,#bbbbbb);" +
      "--b:var(--street-day,inline)var(--street-night,none);" +
      "--c:var(--street-day,none)var(--street-night,inline)" +
      '"><g data-part="lamp"><path fill="var(--a)" d="M0"/><circle r="1" fill="#cccccc" display="var(--b)"/></g>' +
      '<path fill="#dddddd" d="M2" display="var(--c)"/></g></symbol></svg>\n',
  );
});

test("a drawing that goes on outside of its box still does so in its file, as every day, scene and dish does", async () => {
  const files = await appFiles(drawings);
  const closed = drawings
    .filter(({ name }) => /^(?:days|food|ploy|stall|ride|home|visits|trips)\//.test(name))
    .filter(({ file }) => files.get(`${file}.svg`)?.includes(' overflow="visible">') !== true);
  expect(closed.map(({ file }) => file)).toEqual([]);
});

function countsByGroup(some: readonly Drawing[]) {
  const groups = Map.groupBy(some, ({ file }) => file.split("-")[0]);
  return Object.fromEntries([...groups].map(([group, { length }]) => [group, length]));
}

function drawn(light: string): Drawing {
  return {
    file: "test",
    name: "test",
    kind: "test",
    size: { width: 10, height: 10, maxCompressedBytes: 300 },
    draw: (theme) => (theme === "light" ? light : light.replace("<svg", '<svg data-theme="dark"')),
  };
}

function shownByBrowserIn(
  theme: (typeof themes)[number],
  { shapes: [symbol] }: Shape,
): readonly Shape[] {
  const group = symbol?.shapes[0];
  const values = new Map(
    (group?.attributes.get("style") ?? "").split(";").map((declaration) => {
      const [, name = "", light = "", dark = ""] =
        declaration.match(/^(--\w+):var\(--street-day,(.+)\)var\(--street-night,(.+)\)$/) ?? [];
      return [`var(${name})`, { light, dark }[theme]];
    }),
  );
  const show = (shapes: readonly Shape[]): readonly Shape[] =>
    shapes.flatMap(({ tag, attributes, shapes: inner }) => {
      const own = [...attributes].map(
        ([name, value]) => [name, values.get(value) ?? value] as const,
      );
      if (own.some(([name, value]) => name === "display" && value === "none")) return [];
      const seen = own.filter(([name]) => name !== "display");
      return [{ tag, attributes: new Map(seen), shapes: show(inner) }];
    });
  return show(group?.shapes ?? []);
}

function textOf(shapes: readonly Shape[]): string {
  return shapes
    .map(
      ({ tag, attributes, shapes: inner }) =>
        `${tag}${JSON.stringify([...attributes])}(${textOf(inner)})`,
    )
    .join("");
}
