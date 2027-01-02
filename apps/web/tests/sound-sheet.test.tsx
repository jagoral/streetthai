import { useState } from "react";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { SoundSheet } from "../src/features/daily-talk/sound-sheet.tsx";
import { createTalkSwitches, type TalkSwitches } from "../src/features/daily-talk/talk-switches.ts";
import { mapStorage } from "./map-storage.ts";
import { expectReadable, expectTargets } from "./screen-checks.ts";
import { mountTalk, talkWorld, useTalkPage, type TalkWorld } from "./talk-harness.tsx";

useTalkPage();

const sheet = page.getByRole("dialog", { name: "Sound and speaking" });
const row = (name: string) => page.getByRole("switch", { name, exact: true });

interface VisitProps {
  switches: TalkSwitches;
}

function Visit({ switches }: VisitProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [canTalk, setCanTalk] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        Open
      </button>
      <SoundSheet
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        switches={switches}
        canTalk={canTalk}
        onCanTalkChange={setCanTalk}
      />
    </>
  );
}

async function openSheet(world: TalkWorld = talkWorld()) {
  await page.viewport(390, 844);
  mountTalk(world, () => <Visit switches={world.switches} />);
  await page.getByRole("button", { name: "Open" }).click();
  await expect.element(sheet).toBeVisible();
  return world;
}

test("the sheet has five switches, and only what this device keeps is stored", async () => {
  const { storage, switches } = await openSheet();
  expect(switchesShown()).toEqual([
    "Sound: true",
    "Slower voices: false",
    "Write what people say: false",
    "I can talk here: true",
    "Never ask me to speak: false",
  ]);
  expect([...storage]).toEqual([]);

  for (const name of ["Sound", "Slower voices", "Write what people say", "I can talk here"]) {
    await row(name).click();
  }
  await row("Never ask me to speak").click();

  expect([...storage.keys()].toSorted()).toEqual([
    "streetthai.never-speak.v1",
    "streetthai.slow-voices.v1",
    "streetthai.sound-off.v1",
    "streetthai.write-voices.v1",
  ]);
  expect(switches.soundOff.isOn()).toBe(true);
  const nextDay = createTalkSwitches(() => mapStorage(storage));
  expect(Object.values(nextDay).map((one) => one.isOn())).toEqual([true, true, true, true]);
});

test("who is never asked to speak is not asked either whether they can talk here", async () => {
  await openSheet();
  await row("Never ask me to speak").click();
  await expect.element(row("I can talk here")).toBeDisabled();
  await expect.element(row("I can talk here")).not.toBeChecked();
  await row("Never ask me to speak").click();
  await expect.element(row("I can talk here")).toBeChecked();
});

test("the sheet works with the keyboard alone, and gives the focus back", async () => {
  const { switches } = await openSheet();
  for (
    let tabs = 0;
    tabs < 8 && document.activeElement !== row("Slower voices").query();
    tabs += 1
  ) {
    await userEvent.tab();
  }
  await userEvent.keyboard(" ");
  expect(switches.slowVoices.isOn()).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.element(sheet).not.toBeInTheDocument();
  await expect.element(page.getByRole("button", { name: "Open" })).toHaveFocus();
});

test.each(["light", "dark"])(
  "every word of the sheet is readable in the %s theme",
  async (theme) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    await openSheet();
    expectReadable(sheet.element());
    expectTargets(sheet.element());
    await page.getByRole("button", { name: "Done" }).click();
    await expect.element(sheet).not.toBeInTheDocument();
  },
);

function switchesShown(): readonly string[] {
  return page
    .getByRole("switch")
    .elements()
    .map((one) => `${one.textContent}: ${one.getAttribute("aria-checked")}`);
}
