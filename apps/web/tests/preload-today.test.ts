import { expect, test } from "vitest";
import { withTodayPreload } from "../src/preload-today.ts";

const page =
  '<head><link rel="modulepreload" href="/assets/app.js"/></head><body><script>document.scene=1</script><main data-slot="today"></main></body>';
const code = new Map([
  ["today-open-1.js", 'import"./app.js";import{a}from"./part.js"'],
  ["part.js", 'import"./deep.js";import("./later.js")'],
]);

test("Today asks for its code and all that this needs, each file once, after the mark and before the page", () => {
  const html = withTodayPreload(
    page,
    ["today-open-1.js", "part.js"],
    (name) => code.get(name) ?? "",
  );
  expect(html).toContain(
    'if(document.scene&&!("landing"in document.documentElement.dataset))["today-open-1.js","part.js","deep.js"]',
  );
  const order = ["document.scene=1", "if(document.scene&&", "<main"].map((part) =>
    html.indexOf(part),
  );
  expect(order).toEqual(order.toSorted((one, other) => one - other));
});

test("a build whose page has no Today fails", () => {
  expect(() => withTodayPreload("<body></body>", [], () => "")).toThrow("the page of Today");
});
