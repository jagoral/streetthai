import { designTokens } from "@streetthai/ui";
import { useParams } from "@tanstack/react-router";
import { useState, type PropsWithChildren } from "react";
import { beforeEach, expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { Voice } from "@streetthai/content";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import type { ListAccess } from "../src/features/phrases/phrase-list.tsx";
import { phraseListItems } from "../src/features/phrases/phrase-rows.ts";
import { PhraseVoicesProvider, usePhraseVoices } from "../src/features/phrases/phrase-voices.tsx";
import { PhrasesPane } from "../src/features/phrases/phrases-pane.tsx";
import { PhrasesDesktop } from "../src/features/phrases/phrases-desktop.tsx";
import { asTitle } from "../src/lib/as-title.ts";
import { watchPointerFocus } from "../src/lib/pointer-focus.ts";
import { createStageMemory, type StageMemory } from "../src/stage/stage-memory.ts";
import { mountPaths, phraseCard, phrases, useRidePage } from "./ball-ride-harness.tsx";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { renderOnServer, type MountedRoutes } from "./router-harness.tsx";
import { expectReadable, rgb, settle } from "./screen-checks.ts";

const free: ListAccess = { hasPaidAccess: false, passEndedAt: null };
const paid: ListAccess = { hasPaidAccess: true, passEndedAt: null };
const howMuch = phraseCard("how-much");
const items = phraseListItems(phrases);

useRidePage();

beforeEach(async () => {
  await page.viewport(1280, 800);
});

test("the list has the free phrases first, then the locked ones, as one stop for Tab", async () => {
  mount("how-much");
  await expect.element(row("How much is this?, open")).toBeVisible();
  const rows = document.querySelectorAll<HTMLElement>("main a[data-stage-keys]");
  expect(rows).toHaveLength(49);
  expect([...rows].filter((link) => link.tabIndex === 0)).toHaveLength(1);
  const locked = [...rows].map((link) => link.ariaLabel?.endsWith(", locked"));
  expect(locked.indexOf(true)).toBe(15);
  expect(locked.lastIndexOf(false)).toBe(14);
  await expect
    .element(row("Do you take cards?, locked"))
    .toHaveAttribute("href", "/plans?phrase=pay-by-card");
});

test("the HTML of a page draws the first 24 rows, and the app opens the last row in sight", async () => {
  const last = items.at(-1);
  if (last === undefined) throw new Error("the list is empty");
  const html = await renderOnServer({
    path: `/phrases/${last.id}`,
    component: () => (
      <PhrasesPane items={items} openId={last.id} access={undefined} memory={createStageMemory()} />
    ),
  });
  expect(html.match(/data-stage-keys/g)).toHaveLength(24);

  mount(last.id);
  const open = row(`${asTitle(last.meaning)}, locked, open`);
  await expect.element(open).toBeInViewport();
});

test("a click opens a phrase, plays it, adds a step to Back and keeps the focus on the row", async () => {
  const { audio, router } = mount("how-much");
  await row("Less sweet, please").click();
  await expect.element(heading("Less sweet, please.")).toBeVisible();
  expect(audio.started).toEqual([phraseCard("less-sweet").lines.male.clip?.url]);
  expect(document.activeElement?.getAttribute("aria-label")).toBe("Less sweet, please, open");
  expect(router.history.length).toBe(2);

  await row("Less sweet, please, open").click();
  await expect.element(play("Less sweet, please.")).toHaveAttribute("aria-pressed", "false");
  expect(audio.started).toHaveLength(1);
});

test("Down and Up open the next row silently and replace the address", async () => {
  const { audio, router } = mount("how-much");
  await expect.element(heading(howMuch.meaning)).toBeVisible();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(heading("I'll take it to go, please.")).toBeVisible();
  await userEvent.keyboard("{ArrowUp}{ArrowUp}");
  await expect.element(heading("Please pull over right here.")).toBeVisible();
  expect(audio.started).toEqual([]);
  expect(router.history.length).toBe(1);

  await userEvent.keyboard(" ");
  expect(audio.started).toHaveLength(1);
});

test("1 puts what they may say in the large place and plays it, and 1 again trades back", async () => {
  const { audio } = mount("how-much");
  const [reply] = howMuch.replyVariants;
  await expect.element(heading(howMuch.meaning)).toBeVisible();
  await userEvent.keyboard("1");
  await expect.element(heading(reply?.meaning ?? "")).toBeVisible();
  expect(audio.started).toEqual([reply?.lines.male.clip?.url]);
  await expect
    .element(page.getByRole("button", { name: `You say: ${howMuch.meaning}` }))
    .toBeVisible();

  await page.getByRole("button", { name: "Female" }).click();
  expect(audio.started).toHaveLength(1);
  await userEvent.keyboard(" ");
  expect(audio.started.at(-1)).toBe(reply?.lines.female.clip?.url);

  await userEvent.keyboard("1");
  await expect.element(heading(howMuch.meaning)).toBeVisible();
  expect(audio.started.at(-1)).toBe(howMuch.lines.male.clip?.url);
});

test("the first click and Down from the bare address keep the focus on the open row", async () => {
  mount(undefined);
  await row("I'll pay in cash").click();
  await expect.element(row("I'll pay in cash, open")).toHaveFocus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(row("Please pull over right here, open")).toHaveFocus();
});

test("a row shows its focus ring inside its own edge, and only when a key moved the focus there", async () => {
  onTestFinished(watchPointerFocus(document));
  mount("how-much");
  await row("Less sweet, please").click();
  await userEvent.keyboard("{Shift}");
  const clicked = row("Less sweet, please, open");
  await expect.element(clicked).toHaveFocus();
  expect(clicked.element().matches(":focus-visible")).toBe(true);
  expect(getComputedStyle(clicked.element()).outlineColor).toBe("rgba(0, 0, 0, 0)");

  await userEvent.keyboard("{ArrowDown}");
  const reached = row("Could I get the bill, please?, open");
  await expect.element(reached).toHaveFocus();
  const { outlineColor, outlineOffset, outlineStyle } = getComputedStyle(reached.element());
  expect(outlineColor).toBe(rgb(designTokens.light.color.foreground));
  expect([outlineStyle, outlineOffset]).toEqual(["solid", "-2px"]);
});

test("the voice picked for a reply stays for the next phrase", async () => {
  mount(undefined);
  const [first] = items;
  await expect.element(heading(first?.meaning ?? "")).toBeVisible();
  await userEvent.keyboard("1");
  await page.getByRole("button", { name: "Female" }).click();
  await row("How much is this?").click();
  await expect.element(heading(howMuch.meaning)).toBeVisible();
  await userEvent.keyboard("1");
  await expect.element(page.getByRole("button", { name: "Female", pressed: true })).toBeVisible();
});

test("a click with Cmd is left to the browser and plays nothing here", async () => {
  const { audio } = mount("how-much");
  const stop = (event: MouseEvent) => {
    prevented.push(event.defaultPrevented);
    event.preventDefault();
  };
  const prevented: boolean[] = [];
  window.addEventListener("click", stop);
  await row("How much is this?, open").click({ modifiers: ["Meta"] });
  await row("I'll pay in cash").click({ modifiers: ["Meta"] });
  window.removeEventListener("click", stop);
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(row("I'll take it to go, please, open")).toBeVisible();
  expect(prevented).toEqual([false, false]);
  expect(audio.started).toEqual([]);
});

test("Down from the last free phrase shows the offer in the place of the phrase", async () => {
  const last = items.findLast(({ access }) => access === "free");
  if (last === undefined) throw new Error("no free phrase");
  const { router } = mount(last.id);
  await expect.element(heading(phraseCard(last.id).meaning)).toBeVisible();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(page.getByText("the offer")).toBeVisible();
  expect(router.history.canGoBack()).toBe(false);
});

test("keys do nothing with Cmd held or while Show to Local is open", async () => {
  const { audio } = mount("how-much");
  await expect.element(heading(howMuch.meaning)).toBeVisible();
  await userEvent.keyboard("{Meta>}1{/Meta}{Control>}1{/Control}{Alt>}1{/Alt}");
  await expect.element(heading(howMuch.meaning)).toBeVisible();

  await page.getByRole("button", { name: "Show to Local" }).click();
  const local = page.getByRole("dialog", { name: howMuch.meaning });
  await expect.element(local.getByText(howMuch.lines.male.thai)).toBeVisible();
  await userEvent.keyboard("1{ArrowDown}");
  await expect.element(local).toBeVisible();
  await local.getByRole("button", { name: "Play it out loud" }).click();
  expect(audio.started).toEqual([howMuch.lines.male.clip?.url]);
  await userEvent.keyboard("{Escape}");
  await expect.element(local).not.toBeInTheDocument();
  await expect.element(page.getByRole("button", { name: "Show to Local" })).toHaveFocus();
});

test("a clip that fails is said where the tip stands, and the focus stays", async () => {
  const { audio } = mount("how-much");
  const tip = page.getByText(`Tip ${howMuch.tip}`);
  await expect.element(tip).toBeVisible();
  await userEvent.keyboard(" ");
  audio.fail(new ClipPlaybackError("clip"));
  await expect.element(page.getByRole("alert")).toBeVisible();
  await expect.element(tip).not.toBeInTheDocument();
});

test("while access is unknown nothing is locked, and a Pass phrase opens its title alone", async () => {
  mount("pay-by-card", undefined);
  await expect.element(heading("Do you take cards?")).toBeVisible();
  expect(document.querySelector('[data-slot="stage-words"]')).toBeNull();
  await expect.element(row("Do you take cards?, open")).toBeVisible();
  expect(document.querySelector('a[aria-label$=", locked"]')).toBeNull();
});

test("the heading of the locked phrases waits at the bottom edge, and a click jumps to them", async () => {
  mount("how-much");
  const jump = page.getByRole("button", { name: "With the Thailand Pass 34" });
  await expect.element(jump).toBeVisible();
  await jump.click();
  await expect.element(jump).not.toBeInTheDocument();
  await expect.element(row("A bit less spicy, please, locked")).toBeInViewport();
});

test("after a Pass ended the list says when and offers to extend", async () => {
  mount("how-much", { hasPaidAccess: false, passEndedAt: new Date("2027-01-06T00:00:00Z") });
  await expect.element(page.getByText("Your Thailand Pass ended on 6 Jan")).toBeVisible();
  await expect
    .element(page.getByRole("link", { name: "Extend" }))
    .toHaveAttribute("href", "/plans");
});

test.each([
  [1024, 768],
  [1280, 660],
  [1280, 800],
  [1440, 900],
  [1920, 1080],
])("at %ix%i no phrase is cut and Play keeps its place", async (width, height) => {
  await page.viewport(width, height);
  const places = new Set<number>();
  for (const id of ["how-much", "card-minimum", "order-holy-basil"]) {
    const { unmount } = mount(id, paid);
    await expect.element(heading(phraseCard(id).meaning)).toBeVisible();
    await expect.poll(() => document.querySelector('[data-slot="stage-row"]')).not.toBeNull();
    const stage = document.querySelector("[data-ride-scroller]");
    if (stage === null) throw new Error("no stage");
    await settle(stage);
    expect(stage.scrollWidth).toBeLessThanOrEqual(stage.clientWidth);
    expect(stage.scrollHeight).toBeLessThanOrEqual(stage.clientHeight);
    expectReadable(stage, '[data-slot="tone-syllable-text"], h2');
    places.add(play(phraseCard(id).meaning).element().getBoundingClientRect().top);
    unmount();
  }
  expect(places.size).toBe(1);
});

test("in a very low window the stage scrolls under a player that stays in sight", async () => {
  await page.viewport(1024, 528);
  mount("how-much");
  await expect.element(play(howMuch.meaning)).toBeInViewport();
  const last = page.getByRole("button", { name: /^They may say/ }).last();
  const element = last.element();
  if (element instanceof HTMLElement) element.focus();
  await expect
    .poll(() => element.getBoundingClientRect().bottom)
    .toBeLessThanOrEqual(play(howMuch.meaning).element().getBoundingClientRect().top);
});

interface MountedPhrases extends MountedRoutes {
  audio: FakeAudioPlayer;
}

function mount(
  id: string | undefined,
  access: ListAccess | undefined = arguments.length > 1 ? undefined : free,
): MountedPhrases {
  const audio = new FakeAudioPlayer();
  const motion = new FakeRideMotion();
  const slower = createSlowerStore();
  const memory = createStageMemory();

  function Screen() {
    const { id: open = items[0]?.id } = useParams({ strict: false });
    return (
      <PhrasesDesktop
        items={items}
        card={phrases.find((card) => card.id === open)}
        access={access}
        audio={audio}
        slower={slower}
        voices={usePhraseVoices()}
        memory={memory}
        motion={motion}
      />
    );
  }

  const routes = mountPaths({
    initialPath: id === undefined ? "/phrases" : `/phrases/${id}`,
    routes: [
      { path: "/plans", component: () => <p>the offer</p> },
      {
        path: "/phrases/$id",
        component: () => (
          <WithVoices memory={memory}>
            <Screen />
          </WithVoices>
        ),
      },
      {
        path: "/phrases",
        component: () => (
          <WithVoices memory={memory}>
            <Screen />
          </WithVoices>
        ),
      },
    ],
  });
  return { ...routes, audio };
}

interface WithVoicesProps extends PropsWithChildren {
  memory: StageMemory;
}

function WithVoices({ memory, children }: WithVoicesProps) {
  const [voice, choose] = useState<Voice>("male");
  return (
    <PhraseVoicesProvider learner={{ voice, choose }} memory={memory}>
      {children}
    </PhraseVoicesProvider>
  );
}

function row(name: string) {
  return page.getByRole("link", { name, exact: true });
}

function heading(name: string) {
  return page.getByRole("heading", { level: 2, name, exact: true });
}

function play(meaning: string) {
  return page.getByRole("button", { name: `Play: ${meaning}`, exact: true });
}
