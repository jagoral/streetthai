import { designTokensCss } from "@streetthai/ui";
import { afterEach, beforeAll, expect, test } from "vitest";
import { cdp } from "vitest/browser";
import { playOnTop } from "../src/lib/play-on-top.ts";
import globalCss from "../src/styles.css?inline";

const button = document.createElement("span");
button.className = "round-act flex size-14";

const copies = () => document.querySelectorAll("body > [data-act]");

beforeAll(() => {
  const style = document.createElement("style");
  style.textContent = `${designTokensCss}${globalCss}`;
  document.head.append(style);
  document.body.append(button);
});

afterEach(() => setMotion("reduce"));

test("a tap plays one copy over the button, a new tap starts again, and it leaves when it ends", async () => {
  await setMotion("no-preference");

  playOnTop(button);
  const [first] = copies();
  playOnTop(button);

  expect(copies()).toHaveLength(1);
  const [second] = copies();
  if (first === undefined || second === undefined) throw new Error("no copy plays");
  expect(second).not.toBe(first);
  expect(second.getAttribute("aria-hidden")).toBe("true");
  expect(getComputedStyle(second).pointerEvents).toBe("none");
  const { left, top } = button.getBoundingClientRect();
  expect(second.getBoundingClientRect()).toMatchObject({ left, top });
  for (const animation of second.getAnimations({ subtree: true })) animation.finish();
  await expect.poll(() => copies().length).toBe(0);
});

test("with reduced motion nothing plays", () => {
  playOnTop(button);

  expect(copies()).toHaveLength(0);
});

async function setMotion(value: "reduce" | "no-preference"): Promise<void> {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value }],
  });
}
