import { useState, type ReactNode } from "react";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { AppFrame } from "../src/components/app-shell.tsx";
import { SideRail } from "../src/components/side-rail.tsx";
import { placeItems } from "../src/features/three-places/place-items.tsx";
import { useStageKeys, type StageKeys } from "../src/stage/stage-keys.ts";
import { mountScreen, useRidePage } from "./ball-ride-harness.tsx";
import { pressAtOnce } from "./screen-checks.ts";

useRidePage([1280, 800]);

test("in the menu on the left Esc, Space and the numbers work, and Enter and the arrows stay with the menu", async () => {
  const pressed = mountKeys(null);
  await expect.element(page.getByRole("link", { name: "Phrases" })).toBeVisible();
  focus(page.getByRole("link", { name: "Phrases" }).element());
  await userEvent.keyboard("{ArrowDown}{ArrowUp} 2{Escape}");
  expect(pressed).toEqual([" ", "2", "Escape"]);
});

test("on a tick box Space ticks, and the arrows and Enter do nothing on the stage, so a tick is not lost", async () => {
  const pressed = mountKeys(<input type="checkbox" aria-label="Agree" />);
  await expect.element(page.getByRole("checkbox")).toBeVisible();
  focus(page.getByRole("checkbox").element());
  await userEvent.keyboard(" {ArrowDown}{Enter}{Escape}");
  await expect.element(page.getByRole("checkbox")).toBeChecked();
  expect(pressed).toEqual(["Escape"]);
});

test("on a link Space works on the stage, and Enter opens the link", async () => {
  const pressed = mountKeys(<a href="#terms">Terms</a>);
  const link = page.getByRole("link", { name: "Terms" });
  await expect.element(link).toBeVisible();
  let opened = 0;
  link.element().addEventListener("click", (event) => {
    event.preventDefault();
    opened += 1;
  });
  focus(link.element());
  await userEvent.keyboard(" {Enter}");
  expect([pressed, opened]).toEqual([[" "], 1]);
});

test("on a button Space and Enter press the button", async () => {
  const pressed = mountKeys(<button type="button">Save</button>);
  await expect.element(page.getByRole("button", { name: "Save" })).toBeVisible();
  focus(page.getByRole("button", { name: "Save" }).element());
  await userEvent.keyboard(" {Enter}{Escape}");
  expect(pressed).toEqual(["Escape"]);
});

test("in a field every key stays with the field", async () => {
  const pressed = mountKeys(<input aria-label="Name" />);
  await page.getByRole("textbox").click();
  await userEvent.keyboard("2 {ArrowDown}{Escape}");
  await expect.element(page.getByRole("textbox")).toHaveValue("2 ");
  expect(pressed).toEqual([]);
});

test("a key works on a stage from the moment it is drawn, also when it takes the place of another one", async () => {
  const pressed: string[] = [];
  let change = notDrawnYet;
  mountScreen(() => {
    const [name, setName] = useState("Early");
    change = () => setName("Late");
    return (
      <main key={name}>
        <h1>{name}</h1>
        <Stage keys={{ " ": () => void pressed.push(name) }} />
      </main>
    );
  });
  await expect.element(page.getByRole("heading", { name: "Early" })).toBeVisible();
  const watch = new MutationObserver(() => {
    watch.disconnect();
    pressAtOnce(" ");
  });
  watch.observe(document.body, { childList: true, subtree: true });
  change();
  await expect.element(page.getByRole("heading", { name: "Late" })).toBeVisible();
  expect(pressed).toEqual(["Late"]);
});

function notDrawnYet(): void {
  throw new Error("the stage is not drawn yet");
}

/** A screen with the menu on the left, whose stage writes down each key that it takes. */
function mountKeys(children: ReactNode): readonly string[] {
  const pressed: string[] = [];
  const keys: StageKeys = Object.fromEntries(
    ["ArrowDown", "ArrowUp", " ", "Enter", "2", "Escape"].map((key) => [
      key,
      () => void pressed.push(key),
    ]),
  );
  mountScreen(() => (
    <AppFrame rail={<SideRail items={placeItems} current={-1} />}>
      <Stage keys={keys} />
      {children}
    </AppFrame>
  ));
  return pressed;
}

interface StageProps {
  keys: StageKeys;
}

function Stage({ keys }: StageProps) {
  useStageKeys(keys);
  return null;
}

function focus(element: Element): void {
  if (!(element instanceof HTMLElement)) throw new Error("not a control");
  element.focus();
}
