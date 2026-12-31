import { createMeaningsSetting } from "../src/features/phrases/meanings-setting.ts";
import { noPlaces } from "../src/features/topics/places.ts";
import { designTokens } from "@streetthai/ui";
import { useParams } from "@tanstack/react-router";
import { useState, type PropsWithChildren } from "react";
import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { PhraseCard, Voice } from "@streetthai/content";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import type { ListAccess } from "../src/billing/last-access.ts";
import { PhraseVoicesProvider, usePhraseVoices } from "../src/features/phrases/phrase-voices.tsx";
import { PhrasesDesktop } from "../src/features/phrases/phrases-desktop.tsx";
import { asTitle } from "../src/lib/as-title.ts";
import { watchPointerFocus } from "../src/lib/pointer-focus.ts";
import { createFocusReturn } from "../src/lib/focus-return.ts";
import { createStageMemory, type StageMemory } from "../src/stage/stage-memory.ts";
import { mountPaths, phraseCard, useRidePage } from "./ball-ride-harness.tsx";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import type { MountedRoutes } from "./router-harness.tsx";
import { free, paid } from "./topic-page.tsx";
import { changeTheirVoice, expectReadable, rgb, saidAfterSound, settle } from "./screen-checks.ts";

const howMuch = phraseCard("how-much");

useRidePage([1280, 800]);

test("the phrases of the Topic stand beside the open one, under their Scenes, as one stop for Tab", async () => {
  mount("how-much");
  await expect.element(row("How much is this?, open")).toBeVisible();
  const [topic] = frozenCatalog.topics;
  const scenes = topic?.scenes ?? [];
  await expect
    .element(page.getByRole("heading", { level: 1, name: topic?.title ?? "" }))
    .toBeVisible();
  expect(rows().map(({ textContent }) => textContent)).toEqual(
    scenes.flatMap(({ phrases: inScene }) => inScene.map(({ meaning }) => asTitle(meaning))),
  );
  const list = rows()[0]?.parentElement;
  expect([...(list?.querySelectorAll("h2") ?? [])].map(({ textContent }) => textContent)).toEqual(
    scenes.map(({ title }) => title),
  );
  expect(rows().filter(({ tabIndex }) => tabIndex === 0)).toHaveLength(1);
});

test.each(["Escape", "a click"])("%s on the way back opens the Topic", async (way) => {
  const { router } = mount("how-much");
  await expect.element(heading(howMuch.meaning)).toBeVisible();
  if (way === "Escape") await userEvent.keyboard("{Escape}");
  else await page.getByRole("link", { name: "Back to First days" }).click();
  await expect.element(page.getByText("the Topic")).toBeVisible();
  expect(router.state.location.pathname).toBe("/topics/first-days");
});

test("a click opens a phrase, plays it, adds a step to Back and keeps the focus on the row", async () => {
  const { audio, router } = mount("how-much");
  await row("Less sweet, please").click();
  await expect.element(heading("Less sweet, please")).toBeVisible();
  expect(audio.started).toEqual([phraseCard("less-sweet").lines.male.clip?.url]);
  expect(document.activeElement?.getAttribute("aria-label")).toBe("Less sweet, please, open");
  expect(router.history.length).toBe(2);

  await row("Less sweet, please, open").click();
  await expect.element(play("Less sweet, please.")).toHaveAttribute("aria-pressed", "false");
  expect(audio.started).toHaveLength(1);
});

test("Enter on the open row goes on as Down does, in silence, and stays on the last phrase", async () => {
  const { audio, router } = mount("how-much");
  await expect.element(row("How much is this?, open")).toBeVisible();
  const names = rowsOfTopic().map(({ title }) => title);
  focusRow("How much is this?");
  for (const name of names.slice(names.indexOf("How much is this?") + 1)) {
    await userEvent.keyboard("{Enter}");
    await expect.element(row(`${name}, open`)).toHaveFocus();
    await expect.element(row(`${name}, open`)).toBeInViewport();
  }
  await userEvent.keyboard("{Enter}");
  await expect.element(row(`${names.at(-1)}, open`)).toHaveFocus();
  expect(audio.started).toEqual([]);
  expect(router.history.length).toBe(1);
});

test("Enter counts the phrase it leaves, but not when its clip failed", async () => {
  const met: string[] = [];
  const { audio } = mount("how-much", free, {}, (id) => met.push(id));
  const names = rowsOfTopic().map(({ title }) => title);
  const [second, third] = names.slice(names.indexOf("How much is this?") + 1);
  await expect.element(row("How much is this?, open")).toBeVisible();
  await play(howMuch.meaning).click();
  audio.fail(new ClipPlaybackError("clip"));
  await expect.element(page.getByText(/^This clip didn't play/)).toBeVisible();
  focusRow("How much is this?");
  await userEvent.keyboard("{Enter}");
  await expect.element(row(`${second}, open`)).toHaveFocus();
  expect(met).toEqual([]);
  await userEvent.keyboard("{Enter}");
  await expect.element(row(`${third}, open`)).toHaveFocus();
  expect(met).toEqual([rowsOfTopic().find(({ title }) => title === second)?.id]);
});

test("Enter held down goes on once, also onto the last phrase", async () => {
  const last = rowsOfTopic().slice(-3);
  const [from, second, end] = last;
  if (!from || !second || !end) throw new Error("the Topic is too short");
  const { audio } = mount(from.id);
  await expect.element(row(`${from.title}, open`)).toBeVisible();
  focusRow(from.title);
  await userEvent.keyboard("{Enter>6/}");
  await expect.element(row(`${second.title}, open`)).toHaveFocus();
  await userEvent.keyboard("{Enter>6/}");
  await expect.element(row(`${end.title}, open`)).toHaveFocus();
  expect(audio.started).toEqual([]);
});

test("Enter opens another row and keeps its use on a button, and a click without a mouse still plays", async () => {
  const { audio } = mount("how-much");
  await expect.element(row("How much is this?, open")).toBeVisible();
  const openRow = row("How much is this?, open").element();
  openRow.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  await expect.poll(() => audio.started).toHaveLength(1);
  const slower = page.getByRole("button", { name: "Slower" });
  const button = slower.element();
  if (button instanceof HTMLElement) button.focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(slower).toHaveAttribute("aria-pressed", "true");
  await expect.element(heading(howMuch.meaning)).toBeVisible();
  const [first] = rowsOfTopic();
  focusRow(first?.title ?? "");
  await userEvent.keyboard("{Enter}");
  await expect.element(row(`${first?.title}, open`)).toHaveFocus();
});

test("a screen reader gets each syllable of the large line with its tone, also of a reply", async () => {
  mount("how-much");
  await expect.element(heading(howMuch.meaning)).toBeVisible();
  const { thai, syllables } = howMuch.lines.male;
  expect(spoken()).toEqual([
    thai,
    syllables.map(({ soundSpelling, tone }) => `${soundSpelling} ${tone} tone`).join(", "),
  ]);

  await userEvent.keyboard("1");
  const [first] = howMuch.replyVariants[0]?.lines.male.syllables ?? [];
  await expect.poll(() => spoken()[1]).toMatch(`${first?.soundSpelling} ${first?.tone} tone, `);
});

test("Down and Up open the next row silently and replace the address", async () => {
  const { audio, router } = mount("how-much");
  await expect.element(heading(howMuch.meaning)).toBeVisible();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(heading("I'll take it to go, please")).toBeVisible();
  await userEvent.keyboard("{ArrowUp}{ArrowUp}");
  await expect.element(heading("Could I get the bill, please?")).toBeVisible();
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
  await expect.element(heading(asTitle(reply?.meaning ?? ""))).toBeVisible();
  expect(audio.started).toEqual([reply?.lines.male.clip?.url]);
  await expect
    .element(page.getByRole("button", { name: `You say: ${howMuch.meaning}` }))
    .toBeVisible();

  await changeTheirVoice("Female");
  expect(audio.started).toHaveLength(1);
  await userEvent.keyboard(" ");
  expect(audio.started.at(-1)).toBe(reply?.lines.female.clip?.url);

  await userEvent.keyboard("1");
  await expect.element(heading(howMuch.meaning)).toBeVisible();
  expect(audio.started.at(-1)).toBe(howMuch.lines.male.clip?.url);
});

test("Slower plays the large line slowly at once, also a reply", async () => {
  const { audio } = mount("how-much");
  await expect.element(heading(howMuch.meaning)).toBeVisible();
  await userEvent.keyboard("1");
  await expect.poll(() => audio.started).toHaveLength(1);
  audio.finish();
  await expect.element(page.getByRole("button", { name: /^Play: / })).toBeVisible();
  await page.getByRole("button", { name: "Slower" }).click();
  expect(audio.started).toEqual([audio.started[0], audio.started[0]]);
  expect(audio.speed).toBe(0.75);
});

test("both replies are loaded before a click", async () => {
  const { audio } = mount("how-much");
  await expect.element(heading(howMuch.meaning)).toBeVisible();
  const replies = howMuch.replyVariants.slice(0, 2).map(({ lines }) => lines.male.clip?.url);
  await expect.poll(() => audio.loaded).toEqual(expect.arrayContaining(replies));
});

test("a screen reader hears who says the large line, after its Thai and not over it", async () => {
  const { audio } = mount("how-much");
  const [reply] = howMuch.replyVariants;
  await expect.element(heading(howMuch.meaning)).toBeVisible();
  for (const [who, meaning] of [
    ["They may say", reply?.meaning ?? ""],
    ["You say", howMuch.meaning],
  ] as const) {
    await userEvent.keyboard("1");
    await expect.element(heading(asTitle(meaning))).toBeVisible();
    expect(saidAfterSound()).toBe("");
    audio.finish();
    await expect.poll(saidAfterSound).toBe(`${who}: ${asTitle(meaning)}`);
  }
});

test("a click and Down keep the focus on the open row", async () => {
  mount("not-spicy");
  await row("I'll pay in cash").click();
  await expect.element(row("I'll pay in cash, open")).toHaveFocus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(row("I'm learning Thai, open")).toHaveFocus();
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
  const reached = row("Can I pay by scanning a QR code?, open");
  await expect.element(reached).toHaveFocus();
  const { outlineColor, outlineOffset, outlineStyle } = getComputedStyle(reached.element());
  expect(outlineColor).toBe(rgb(designTokens.light.color.foreground));
  expect([outlineStyle, outlineOffset]).toEqual(["solid", "-2px"]);
});

test("the voice picked for a reply stays for the next phrase", async () => {
  mount("pay-cash");
  await expect.element(heading("I'll pay in cash")).toBeVisible();
  await userEvent.keyboard("1");
  await changeTheirVoice("Female");
  await row("How much is this?").click();
  await expect.element(heading(howMuch.meaning)).toBeVisible();
  await userEvent.keyboard("1");
  await page.getByRole("button", { name: "More" }).click();
  await expect.element(page.getByRole("button", { name: "Their voice Female" })).toBeVisible();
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

test("Down stays in the Topic: after its last phrase nothing opens", async () => {
  const { router } = mount("stop-here");
  await expect.element(heading("Please pull over right here")).toBeVisible();
  await userEvent.keyboard("{ArrowDown}{ArrowUp}");
  await expect.element(heading("Where is the restroom?")).toBeVisible();
  expect(router.state.location.pathname).toBe("/phrases/where-toilet");
});

test("a reaction says when to say it where the replies stand, and 1 and 2 rest", async () => {
  const { audio } = mount("how-much", free, {
    replyVariants: [],
    cue: "a friend shows you the price of a new shirt.",
  });
  await expect
    .element(page.getByText("a friend shows you the price of a new shirt."))
    .toBeVisible();
  expect(page.getByRole("button", { name: /^They may say/ }).elements()).toHaveLength(0);
  await userEvent.keyboard("12");
  await expect.element(heading(howMuch.meaning)).toBeVisible();
  expect(audio.started).toEqual([]);
});

test("keys do nothing with Cmd held or while Show to a local is open", async () => {
  const { audio } = mount("how-much");
  await expect.element(heading(howMuch.meaning)).toBeVisible();
  await userEvent.keyboard("{Meta>}1{/Meta}{Control>}1{/Control}{Alt>}1{/Alt}");
  await expect.element(heading(howMuch.meaning)).toBeVisible();

  await page.getByRole("button", { name: "Show to a local" }).click();
  const local = page.getByRole("dialog", { name: howMuch.meaning });
  await expect.element(local.getByText(howMuch.lines.male.thai)).toBeVisible();
  await userEvent.keyboard("1{ArrowDown}");
  await expect.element(local).toBeVisible();
  await local.getByRole("button", { name: "Play it out loud" }).click();
  expect(audio.started).toEqual([howMuch.lines.male.clip?.url]);
  await userEvent.keyboard("{Escape}");
  await expect.element(local).not.toBeInTheDocument();
  await expect.element(page.getByRole("button", { name: "Show to a local" })).toHaveFocus();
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
    const { unmount } = mount(id, paid, { cue: longCue });
    await expect.element(heading(asTitle(phraseCard(id).meaning))).toBeVisible();
    await expect.element(page.getByText(longCue)).toBeVisible();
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

const longCue = "It is the Thai New Year, and people in the street throw water.";

interface MountedPhrases extends MountedRoutes {
  audio: FakeAudioPlayer;
}

function mount(
  id: string,
  access: ListAccess | undefined = arguments.length > 1 ? undefined : free,
  change: Partial<PhraseCard> = {},
  onMeet?: (id: string) => void,
): MountedPhrases {
  const audio = new FakeAudioPlayer();
  const motion = new FakeRideMotion();
  const slower = createSlowerStore();
  const memory = createStageMemory();

  function Screen() {
    const { id: open = id } = useParams({ strict: false });
    const card = phraseCard(open);
    const topic = frozenCatalog.topics.find((one) => one.id === card.topicId);
    if (topic === undefined) throw new Error(`${open} has no Topic`);
    return (
      <PhrasesDesktop
        meanings={createMeaningsSetting(() => window.localStorage)}
        topic={topic}
        places={noPlaces}
        card={{ ...card, ...change }}
        access={access}
        audio={audio}
        slower={slower}
        voices={usePhraseVoices()}
        memory={memory}
        focusReturn={createFocusReturn()}
        motion={motion}
        onMeet={() => onMeet?.(open)}
      />
    );
  }

  const routes = mountPaths({
    initialPath: `/phrases/${id}`,
    routes: [
      { path: "/topics/$id", component: () => <p>the Topic</p> },
      {
        path: "/phrases/$id",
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

interface TopicRow {
  readonly id: string;
  readonly title: string;
}

/** The phrases of the Topic of "How much is this?", as its list shows them. */
function rowsOfTopic(): readonly TopicRow[] {
  return frozenCatalog.phrases
    .filter(({ topicId }) => topicId === howMuch.topicId)
    .map(({ id, meaning }) => ({ id, title: asTitle(meaning) }));
}

/** What a screen reader gets of the large line: the Thai, then the syllables with their tones. */
function spoken(): readonly (string | null)[] {
  return [...document.querySelectorAll('[data-slot="stage-words"] > p.sr-only')].map(
    ({ textContent }) => textContent,
  );
}

function focusRow(title: string): void {
  rows()
    .find(({ textContent }) => textContent === title)
    ?.focus();
}

function rows(): readonly HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>("main a.stage-list-row")];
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
