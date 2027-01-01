import { hasBothVoices, parseStudioPack } from "@streetthai/content";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import frozenPairs from "../../../src/content/fixtures/opposites.json";
import { hear, open, pairsId, step, word } from "./moving-pictures-harness.tsx";
import { checkMovingSet } from "./moving-set-checks.tsx";
import { framesPassed } from "./screen-checks.ts";

checkMovingSet(pairsId, { staysInFrame: true });

test("near and far stand side by side under each of the two, and one tap plays one of them once", async () => {
  const app = await open({}, pairsId);
  await hear(app, "near");
  for (const meaning of ["far", "near", "far"]) {
    const clips = app.audio.started.length;
    await compared(meaning).click();
    await expect.element(compared(meaning)).toHaveAttribute("aria-current", "true");
    await expect.element(word("near")).not.toHaveAttribute("aria-current");
    expect(app.audio.started.slice(clips)).toEqual([clipOf(meaning)]);
    expect(step()).toBe("1");
    app.audio.finish();
    await expect.element(compared(meaning)).not.toHaveAttribute("aria-current");
  }
  await framesPassed();
  expect(app.audio.started).toHaveLength(4);
  expect(step()).toBe("1");
  await hear(app, "cheap");
  await expect.element(compared("far")).not.toBeInTheDocument();
});

test("a tap on one of the two stops the word that still sounds, and never do two sound", async () => {
  const app = await open({}, pairsId);
  await word("near").click();
  await expect.poll(() => app.audio.started).toEqual([clipOf("near")]);
  for (const [tapped, stopped, clip] of [
    [compared("far"), word("near"), clipOf("far")],
    [compared("near"), compared("far"), clipOf("near")],
    [word("near"), compared("near"), clipOf("near")],
  ] as const) {
    const clips = app.audio.started.length;
    await tapped.click();
    await expect.element(tapped).toHaveAttribute("aria-current", "true");
    await expect.element(stopped).not.toHaveAttribute("aria-current");
    expect(app.audio.started).toHaveLength(clips + 1);
    expect(app.audio.started.at(-1)).toBe(clip);
  }
});

test("a screen reader finds near and far as two buttons of one group", async () => {
  await open({}, pairsId);
  await word("near").click();
  const group = page.getByRole("group", { name: "The same sounds, another tone:" });
  await expect.element(group).toBeVisible();
  const names = [...group.element().querySelectorAll("button")].map((button) =>
    button.getAttribute("aria-label"),
  );
  expect(names).toEqual(["Compare near, glâi falling tone", "Compare far, glai mid tone"]);
});

test("near and far have the same sounds in another tone", () => {
  const spelled = pairs.slice(0, 2).map(({ lines: { male } }) => male.syllables);
  expect(spelled.map((said) => said.map(({ tone }) => tone))).toEqual([["falling"], ["mid"]]);
  const [near, far] = spelled.map((said) =>
    said.map(({ soundSpelling }) => soundSpelling.normalize("NFD").replaceAll(/\p{M}/gu, "")),
  );
  expect(near).toEqual(far);
});

const pairs = parseStudioPack(frozenPairs).words.filter(hasBothVoices);

function compared(meaning: string) {
  return page.getByRole("button", { name: new RegExp(`^Compare ${meaning},`) });
}

function clipOf(meaning: string): string | undefined {
  return pairs.find((one) => one.meaning === meaning)?.lines.male.clip?.url;
}
