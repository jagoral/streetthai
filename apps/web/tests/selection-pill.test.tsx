import type { Voice } from "@streetthai/content";
import { useState } from "react";
import { afterEach, expect, test } from "vitest";
import { cdp, page } from "vitest/browser";
import { StageChoice } from "../src/stage/stage-controls.tsx";
import { mountScreen, useRidePage } from "./ball-ride-harness.tsx";

useRidePage();

afterEach(() => allowMotion(false));

test("the pill stands under the choice, and jumps with less motion", async () => {
  mountScreen(() => <Chooser />);
  for (const name of ["Female", "Male"]) {
    const option = page.getByRole("button", { name, exact: true });
    await option.click();
    await expect.poll(() => distance(option.element())).toBeLessThan(1);
    expect(option.element().getBoundingClientRect().width).toBeCloseTo(pill().width, 0);
  }
});

test("the pill flows to the option that is clicked", async () => {
  await allowMotion(true);
  mountScreen(() => <Chooser />);
  const female = page.getByRole("button", { name: "Female", exact: true });
  await expect.element(female).toBeVisible();
  const start = pill().x;
  const places = new Set<number>();
  const slider = document.querySelector("[data-selection-pill]");
  if (slider === null) throw new Error("no pill");
  const watcher = new MutationObserver(() => places.add(pill().x));
  watcher.observe(slider, { attributes: true });
  await female.click();
  await expect.poll(() => distance(female.element())).toBeLessThan(0.5);
  watcher.disconnect();
  const end = female.element().getBoundingClientRect().x;
  expect([...places].filter((x) => x > start + 2 && x < end - 2).length).toBeGreaterThan(1);
});

function Chooser() {
  const [voice, setVoice] = useState<Voice>("male");
  return <StageChoice label="Voice" options={voiceOptions} chosen={voice} onChoose={setVoice} />;
}

function pill(): DOMRect {
  const slider = document.querySelector("[data-selection-pill]");
  if (slider === null) throw new Error("no pill");
  return slider.getBoundingClientRect();
}

function distance(option: Element): number {
  return Math.abs(option.getBoundingClientRect().x - pill().x);
}

async function allowMotion(isAllowed: boolean): Promise<void> {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: isAllowed ? "no-preference" : "reduce" }],
  });
}

const voiceOptions = [
  { value: "male", text: "Male" },
  { value: "female", text: "Female" },
] as const;
