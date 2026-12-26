import type { PhraseCard } from "@streetthai/content";
import { useNavigate, useParams } from "@tanstack/react-router";
import { designTokensCss } from "@streetthai/ui";
import { afterEach, beforeAll, beforeEach, expect, test } from "vitest";
import { cdp, page, userEvent } from "vitest/browser";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import type { PhraseNeighbours } from "../src/features/phrases/phrase-swipe.tsx";
import { asTitle } from "../src/lib/as-title.ts";
import globalCss from "../src/styles.css?inline";
import { phraseCard } from "./ball-ride-harness.tsx";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { PhraseCardPage } from "./phrase-card-page.tsx";
import { cardWithClip, seedPhrases } from "./phrase-content.ts";
import { mountRoutes, type MountedRoutes } from "./router-harness.tsx";
import { loadFonts, saidAfterSound } from "./screen-checks.ts";

const [previous, card, next] = seedPhrases();
if (previous === undefined || card === undefined || next === undefined) {
  throw new Error("the seed has fewer than three phrases");
}
const between: PhraseNeighbours = { previous, next };
const middle = { ...card, lines: cardWithClip("male").lines };
const mounted: MountedRoutes[] = [];

beforeAll(async () => {
  const style = document.createElement("style");
  style.textContent = `${designTokensCss}${globalCss}`;
  document.head.append(style);
  await loadFonts();
});

beforeEach(async () => {
  await page.viewport(360, 740);
});

afterEach(() => {
  for (const routes of mounted.splice(0)) routes.unmount();
});

test("the phrase follows the finger with its neighbour beside it, and a far drag opens that one", async () => {
  const opened = await mountBetween(between);

  finger("pointerdown", { x: 300 });
  finger("pointermove", { x: 280 });
  finger("pointermove", { x: 180 });
  expect(shift()).toBe(-100);
  expect(neighbourText()).toContain(asTitle(next.meaning));
  finger("pointermove", { x: 140 });
  finger("pointerup", { x: 140, after: 500 });

  await expect.poll(() => opened).toEqual([next.id]);
});

test("a quick flick opens the phrase before it, and a short slow drag opens nothing", async () => {
  const opened = await mountBetween(between);

  finger("pointerdown", { x: 100 });
  finger("pointermove", { x: 115 });
  finger("pointermove", { x: 160, after: 400 });
  finger("pointerup", { x: 160, after: 200 });
  await expect.poll(shift).toBe(0);
  expect(opened).toEqual([]);

  finger("pointerdown", { x: 100 });
  finger("pointermove", { x: 115 });
  finger("pointermove", { x: 160, after: 16 });
  finger("pointerup", { x: 160, after: 8 });
  await expect.poll(() => opened).toEqual([previous.id]);
});

test("a flick back, a cancelled drag, a scroll and the last phrase all leave the phrase in its place", async () => {
  const opened = await mountBetween({ previous, next: undefined });

  finger("pointerdown", { x: 300 });
  finger("pointermove", { x: 280 });
  finger("pointermove", { x: 100 });
  expect(shift()).toBe(-36);
  finger("pointerup", { x: 100, after: 200 });
  await expect.poll(shift).toBe(0);

  finger("pointerdown", { x: 50 });
  finger("pointermove", { x: 65 });
  finger("pointermove", { x: 300, after: 300 });
  finger("pointermove", { x: 280, after: 16 });
  finger("pointerup", { x: 280, after: 8 });
  await expect.poll(shift).toBe(0);

  finger("pointerdown", { x: 50 });
  finger("pointermove", { x: 65 });
  finger("pointermove", { x: 300 });
  finger("pointercancel", { x: 300 });
  await expect.poll(shift).toBe(0);

  finger("pointerdown", { x: 100, y: 300 });
  finger("pointermove", { x: 120, y: 360 });
  expect(shift()).toBe(0);
  finger("pointerup", { x: 120, y: 360 });
  expect(opened).toEqual([]);
});

test("the edges of the screen belong to the browser, whose own swipe goes back", async () => {
  await mountBetween(between);
  for (const x of [20, 340]) {
    finger("pointerdown", { x });
    finger("pointermove", { x: 180 });
    finger("pointermove", { x: 170 });
    expect(shift()).toBe(0);
    finger("pointerup", { x: 170 });
  }
});

test("Next phrase goes on in silence, and a finger on the screen ends the slide at once", async () => {
  await animated(async () => {
    const audio = new FakeAudioPlayer();
    const opened = await mountBetween(between, audio);
    await page.getByRole("button", { name: "Play your line" }).click();
    expect(audio.stops).toBe(0);
    click(onward("Next phrase").element());
    await expect.poll(shift).toBeLessThan(0);
    expect(audio.stops).toBe(1);
    expect(opened).toEqual([]);
    track().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: 200 }));
    await expect.poll(() => opened, { timeout: 200, interval: 5 }).toEqual([next.id]);
    expect(audio.started).toHaveLength(1);
  });
});

test("a phrase that a finger lets go springs back, and a finger can take it on the way", async () => {
  await animated(async () => {
    const opened = await mountBetween(between);
    finger("pointerdown", { x: 300 });
    finger("pointermove", { x: 280 });
    finger("pointermove", { x: 200, after: 400 });
    finger("pointerup", { x: 200, after: 200 });
    finger("pointerdown", { x: 200 });
    finger("pointermove", { x: 180 });
    const held = shift();
    expect(held).toBeLessThan(0);
    finger("pointermove", { x: 170 });
    expect(shift()).toBeCloseTo(held - 10, 0);
    finger("pointercancel", { x: 170 });
    await expect.poll(shift).toBe(0);
    expect(opened).toEqual([]);
  });
});

test("the last phrase ends with Done, and a keyboard reaches the phrase before by a link", async () => {
  await mountBetween({ previous, next: undefined });
  await expect.element(onward("Done")).toHaveAttribute("href", "/topics/first-days");
  expect(onward("Next phrase").query()).toBeNull();
  expect(page.getByRole("heading", { level: 1 }).elements()).toHaveLength(1);
  const link = page.getByRole("link", { name: `Previous phrase: ${asTitle(previous.meaning)}` });
  const element = link.element();
  if (element instanceof HTMLElement) element.focus();
  await expect.element(link).toBeVisible();
  expect(element.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  await userEvent.keyboard("{Enter}");

  await expect.element(page.getByText(`opened ${previous.id}`)).toBeVisible();
});

test.each([
  [360, 740],
  [640, 400],
  [320, 568],
])("at %ix%i the link to the phrase before stands over the buttons", async (width, height) => {
  await page.viewport(width, height);
  await mountBetween(between);
  const link = page.getByRole("link", { name: /^Previous phrase: / });
  const tabs = document.querySelectorAll("a, button").length;
  for (let press = 0; press < tabs && document.activeElement !== link.query(); press += 1) {
    await userEvent.tab();
  }

  await expect.element(link).toHaveFocus();
  await expect.poll(() => isOnTop(link.element())).toBe(true);
});

test("Next phrase leads on also while the card of that phrase is not loaded", async () => {
  await mountBetween({ previous, next: undefined }, new FakeAudioPlayer(), next.id);
  await onward("Next phrase").click();
  await expect.element(page.getByText(`opened ${next.id}`)).toBeVisible();
});

test("every quick press of the key goes one phrase on, also while a slide runs", async () => {
  await animated(async () => {
    await mountDeck(0);
    const key = onward("Next phrase").element();
    for (let press = 0; press < 3; press += 1) {
      await expectOpen(Math.max(0, press - 1));
      click(key);
      await expect.poll(shift).toBeLessThan(0);
    }
    await expectOpen(3);
    expect(document.contains(key)).toBe(true);
  });
});

test("the way back to the first phrase leaves the focus on its title, and Save works again there", async () => {
  const toggled = await mountDeck(0);
  await onward("Next phrase").click();
  await expectOpen(1);
  const link = page.getByRole("link", { name: /^Previous phrase: / }).element();
  if (link instanceof HTMLElement) link.focus();
  await userEvent.keyboard("{Enter}");

  await expectOpen(0);
  expect(document.activeElement).toBe(page.getByRole("heading", { level: 1 }).element());
  await page.getByRole("button", { name: /^Save/ }).click();
  expect(toggled).toEqual([deckCard(0).id]);
});

test("a reply that still plays is not named while its phrase slides away", async () => {
  await animated(async () => {
    const audio = new FakeAudioPlayer();
    const opened = await mountBetween(between, audio, next.id, phraseCard("pay-together"));
    await page.getByRole("button", { name: /^They may say: / }).click();
    await expect.poll(() => audio.started).toHaveLength(1);
    click(onward("Next phrase").element());
    await expect.poll(() => audio.stops).toBeGreaterThan(0);
    while (opened.length === 0) {
      expect(saidAfterSound()).toBe("");
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    expect(opened).toEqual([next.id]);
  });
});

/** Whether nothing lies over the first line or the last line of the element. */
function isOnTop(element: Element): boolean {
  const { left, width, top, bottom } = element.getBoundingClientRect();
  return [top + 4, bottom - 4].every((y) =>
    element.contains(document.elementFromPoint(left + width / 2, y)),
  );
}

function onward(name: string) {
  return page.getByRole("link", { name, exact: true });
}

function click(element: Element): void {
  element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
}

function emulate(value: string): Promise<unknown> {
  return cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value }],
  });
}

function Opened() {
  return <p>opened {useParams({ strict: false }).id}</p>;
}

/** Runs a test with the motion that the tests otherwise leave out. */
async function animated(run: () => Promise<void>): Promise<void> {
  await emulate("no-preference");
  try {
    await run();
  } finally {
    await emulate("reduce");
  }
}

interface FingerPlace {
  x: number;
  y?: number;
  /** How long, in ms, after the event before it. */
  after?: number;
}

let clock = 0;

function finger(type: string, { x, y = 300, after = 100 }: FingerPlace): void {
  clock += after;
  const event = new PointerEvent(type, {
    bubbles: true,
    isPrimary: true,
    pointerId: 1,
    clientX: x,
    clientY: y,
  });
  Object.defineProperty(event, "timeStamp", { value: clock });
  track().dispatchEvent(event);
}

function track(): HTMLElement {
  const element = document.querySelector('[data-slot="phrase-swipe"]');
  if (!(element instanceof HTMLElement)) throw new Error("no phrase to swipe");
  return element;
}

function shift(): number {
  return new DOMMatrixReadOnly(getComputedStyle(track()).transform).m41;
}

function neighbourText(): string | null | undefined {
  return track().querySelector("[inert].left-full")?.textContent;
}

async function mountBetween(
  neighbours: PhraseNeighbours,
  audio = new FakeAudioPlayer(),
  nextId = neighbours.next?.id,
  shown: PhraseCard = middle,
): Promise<string[]> {
  const opened: string[] = [];
  const open = ({ id }: PhraseCard) => opened.push(id);
  mounted.push(
    mountRoutes({
      initialPath: "/",
      routes: [
        {
          path: "/",
          component: () => (
            <PhraseCardPage
              card={shown}
              audio={audio}
              slower={createSlowerStore()}
              neighbours={neighbours}
              nextId={nextId}
              onOpen={open}
            />
          ),
        },
        {
          path: "/phrases/$id",
          component: Opened,
        },
      ],
    }),
  );
  await expect
    .element(page.getByRole("heading", { level: 1, name: asTitle(shown.meaning) }))
    .toBeVisible();
  return opened;
}

function deckCard(at: number): PhraseCard {
  const found = seedPhrases()[at];
  if (found === undefined) throw new Error(`the seed has no phrase ${at}`);
  return found;
}

async function expectOpen(at: number): Promise<void> {
  await expect
    .element(page.getByRole("heading", { level: 1 }))
    .toHaveTextContent(asTitle(deckCard(at).meaning));
}

/** Mounts phrases that open one another by their address, and returns the ids that Save heard. */
async function mountDeck(first: number): Promise<string[]> {
  const toggled: string[] = [];
  const audio = new FakeAudioPlayer();
  const slower = createSlowerStore();
  const cards = seedPhrases();
  function Deck() {
    const { id } = useParams({ strict: false });
    const navigate = useNavigate();
    const at = cards.findIndex((one) => one.id === id);
    const toggle = () => {
      toggled.push(deckCard(at).id);
    };
    return (
      <PhraseCardPage
        card={deckCard(at)}
        audio={audio}
        slower={slower}
        neighbours={{ previous: cards[at - 1], next: cards[at + 1] }}
        nextId={cards[at + 1]?.id}
        onOpen={(other) => void navigate({ to: "/phrases/$id", params: { id: other.id } })}
        saved={{
          list: undefined,
          rows: [],
          walk: [],
          isInWalk: false,
          save: { isSaved: false, moves: false, message: undefined, toggle },
        }}
      />
    );
  }
  mounted.push(
    mountRoutes({
      initialPath: `/phrases/${deckCard(first).id}`,
      routes: [{ path: "/phrases/$id", component: Deck }],
    }),
  );
  await expectOpen(first);
  return toggled;
}
