import { afterEach, expect, test } from "vitest";
import globalCss from "../src/styles.css?inline";
import { boxOf } from "./screen-checks.ts";

const added: Element[] = [];

afterEach(() => {
  for (const element of added.splice(0)) element.remove();
});

test("with reduced motion a style change starts no transition, so a screen has its size at once", () => {
  const style = document.createElement("style");
  style.textContent = globalCss;
  const box = document.createElement("div");
  box.className = "transition-all duration-300";
  box.style.height = "10px";
  added.push(style, box);
  document.head.append(style);
  document.body.append(box);
  expect(box.getBoundingClientRect().height).toBe(10);

  box.style.height = "50px";

  expect(box.getBoundingClientRect().height).toBe(50);
  expect(box.getAnimations()).toEqual([]);
});

test.each([
  { window: "a small window", look: "data-starting-style:scale-97" },
  {
    window: "a sheet from below",
    look: "data-starting-style:[transform:translateY(100%)]",
  },
  {
    window: "a sheet from a side",
    look: "data-starting-style:translate-x-[2.5rem]",
    side: "right",
  },
])("with reduced motion $window has its size and place from its first frame", ({ look, side }) => {
  const style = document.createElement("style");
  style.textContent = globalCss;
  const box = document.createElement("div");
  box.className = look;
  box.style.width = "80px";
  box.style.height = "80px";
  if (side !== undefined) box.dataset["side"] = side;
  added.push(style, box);
  document.head.append(style);
  document.body.append(box);
  const open = boxOf(box);
  expect(open.width).toBe(80);

  box.dataset["startingStyle"] = "";

  expect(boxOf(box)).toEqual(open);
});
