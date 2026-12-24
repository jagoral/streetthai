import type { PhraseCard } from "@streetthai/content";
import { designTokensCss } from "@streetthai/ui";
import { afterEach, beforeAll, beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import type { PhraseNeighbours } from "../src/features/phrases/phrase-swipe.tsx";
import { asTitle } from "../src/lib/as-title.ts";
import globalCss from "../src/styles.css?inline";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { PhraseCardPage } from "./phrase-card-page.tsx";
import { seedPhrases } from "./phrase-content.ts";
import { mountRoutes, type MountedRoutes } from "./router-harness.tsx";
import { loadFonts } from "./screen-checks.ts";

const [previous, card, next] = seedPhrases();
if (previous === undefined || card === undefined || next === undefined) {
  throw new Error("the seed has fewer than three phrases");
}
const between: PhraseNeighbours = { previous, next };
const middle = card;
const following = next;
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

test("a keyboard and a screen reader reach both neighbours by a link, and read only the open phrase", async () => {
  await mountBetween(between);
  expect(page.getByRole("heading", { level: 1 }).elements()).toHaveLength(1);
  const link = page.getByRole("link", { name: `Next phrase: ${asTitle(next.meaning)}` });
  await expect
    .element(page.getByRole("link", { name: `Previous phrase: ${asTitle(previous.meaning)}` }))
    .toHaveAttribute("href", `/phrases/${previous.id}`);

  const element = link.element();
  if (element instanceof HTMLElement) element.focus();
  await expect.element(link).toBeVisible();
  expect(element.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  await userEvent.keyboard("{Enter}");

  await expect.element(page.getByText(`opened ${next.id}`)).toBeVisible();
});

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

async function mountBetween(neighbours: PhraseNeighbours): Promise<string[]> {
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
              card={middle}
              audio={new FakeAudioPlayer()}
              slower={createSlowerStore()}
              neighbours={neighbours}
              onOpen={open}
            />
          ),
        },
        { path: "/phrases/$id", component: () => <p>opened {following.id}</p> },
      ],
    }),
  );
  await expect
    .element(page.getByRole("heading", { level: 1, name: asTitle(middle.meaning) }))
    .toBeVisible();
  return opened;
}
