import { afterEach, expect, test } from "vitest";
import globalCss from "../src/styles.css?inline";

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
