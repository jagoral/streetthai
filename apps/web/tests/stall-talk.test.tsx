import {
  createContentCatalog,
  stallOthers,
  stallPhrases,
  stallWishes,
  type ConversationCard,
  type StallPrice,
  type Voice,
  type WordLine,
} from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { slowerRate } from "../src/components/slower-toggle.tsx";
import { StallTalk } from "../src/features/stall/stall-talk.tsx";
import { createStallVisits, type LastVisit } from "../src/features/stall/stall-visits.ts";
import { mountPaths, useRidePage } from "./ball-ride-harness.tsx";
import { act, glide, key } from "./build-up-harness.tsx";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { mapStorage } from "./map-storage.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  expectTextInside,
  settle,
} from "./screen-checks.ts";
import { growText, resetText, zoomText } from "./zoom-text.ts";

const stall = await createContentCatalog("user-testing", committedLibrary).getStallTalk();
if (stall === undefined) throw new Error("the library has no talk at the stall");
const talk = stall;
const { lines, prices, drinks, countries } = talk;
const [tea, mango = tea] = drinks;
const everything = new Set<string>([
  ...Object.values(stallPhrases),
  ...Object.values(stallWishes),
  ...Object.values(stallOthers).flat(),
]);
const before: LastVisit = {
  visits: 1,
  drink: "A Thai iced tea",
  baht: 20,
  said: [...drinks.map(({ card }) => card.id), ...everything],
};
const third: LastVisit = { ...before, visits: 2 };
/** After a talk in which only the tea was ordered, so that the next one shows the phrases with their words. */
const onlyTea: LastVisit = { ...before, said: [tea.card.id] };

useRidePage([390, 844]);
afterEach(resetText);

test("the Learner orders, wishes, understands and pays, and the seller comes back to the wish", async () => {
  const opened = await open();
  await expect
    .element(page.getByRole("heading", { name: "The seller will say one of these prices." }))
    .toHaveFocus();
  expect(opened.audio.started).toEqual([]);
  await press("Play 30 baht");
  expect(opened.audio.started).toEqual([prices[1]?.card.lines.female.clip?.url]);
  await press("Go to the stall");
  expect(heading()).toBe("It is your turn.");
  expect([onStall(), pictures()]).toEqual([2, 2]);
  expect(text()).toContain("tea, iced, one, glass");

  await expectGoal("What would you like to drink? You decide.");
  await choose(tea.card.lines.male);
  expect(heading()).toBe("One Thai iced tea, please.");
  expect(pictures()).toBe(0);
  expect(opened.audio.started.at(-1)).toBe(tea.card.lines.male.clip?.url);
  await glide(opened.motion, 6000);
  expect(heading()).toBe("One Thai iced tea, please.");
  await press("I said it");
  expect(heading()).toBe("Sure, got it.");
  expect(pictures()).toBe(1);
  expect(choices()).toEqual([]);
  await hear(opened);

  await expectGoal("Tell the seller one more thing. You decide.");
  expect(text()).toContain("sweet, not much, okay?");
  await choose(lines.lessSweet.lines.male);
  expect(text()).toContain("Say it aloud with the voice.");
  expect(text()).not.toContain("Right.");
  await press("I said it");

  await startSound(opened);
  expect(heading()).toBe("Listen.");
  expect(opened.audio.started.at(-1)).toBe(lines.isLessSweet.lines.female.clip?.url);
  await hear(opened);
  await press("Less sugar");
  expect(heading()).toBe("Less sweet, right?");
  await hear(opened);
  await expectGoal("That is what you asked for. Say so.");
  await choose(lines.right.lines.male);
  await press("I said it");
  expect(text()).toContain("The seller makes your drink with less sugar.");
  await hear(opened);

  await expectGoal("Your drink is ready. Ask the price.");
  expect(text()).not.toContain("this, how much");
  await choose(lines.askPrice.lines.male);
  expect(text()).toContain("Right. Say it aloud with the voice.");
  await press("I said it");
  await startSound(opened);
  expect(heading()).toBe("Listen.");
  expect(text()).not.toMatch(/yîi|hâa|Twenty|Fifty/);
  const right = priceThatSounds(opened);
  await hear(opened);
  await press(`${right.baht} baht`);
  expect(heading()).toBe(right.card.meaning);
  expect(text()).toContain("Right.");
  await hear(opened);

  await expectGoal("How would you like to pay? You decide.");
  await choose(lines.askToPay.lines.male);
  await press("I said it");
  await startSound(opened);
  await hear(opened);
  await press("Yes");
  expect(heading()).toBe("I only take cash.");
  expect(text()).toContain("Not quite. You chose “Yes”.");
  expect(text()).toContain("Many small stalls take no cards, so carry some cash.");
  await hear(opened);
  await expectGoal("That is no problem. Say so.");
  await choose(lines.noWorries.lines.male);
  await press("I said it");
  expect(heading()).toBe("OK!");
  expect(text()).toContain("The seller gives you your drink.");
  await hear(opened);

  await expectGoal("You have your drink. Thank the seller.");
  await choose(lines.thanks.lines.male);
  expect(opened.visits.last()).toBeUndefined();
  await press("I said it");
  expect(heading()).toBe("Your drink is paid for.");
  expect(text()).toContain("Seller: Thank you!");
  expect(opened.audio.started.at(-1)).toBe(lines.thanksToo.lines.female.clip?.url);
  expect(text()).toContain(
    `A Thai iced tea, less sweet, ${right.baht} baht, in cash. You understood 2 of 3 answers.`,
  );
  expect(text()).toContain("Next time you can talk a little with the seller while you wait.");
  expect(opened.visits.last()).toEqual({
    visits: 1,
    drink: "A Thai iced tea",
    baht: right.baht,
    said: [
      "dish: thai-iced-tea",
      "less-sweet",
      "thats-right",
      "how-much",
      "can-i-pay-by-card",
      "no-worries",
      "thank-you",
    ],
  });

  await press("Play. How much is this?");
  expect(opened.audio.started.at(-1)).toBe(lines.askPrice.lines.male.clip?.url);
  await press("Again");
  expect(heading()).toBe("It is your turn.");
  expect(text()).toContain("Last time you had a Thai iced tea.");
  await expect.element(page.getByText("Which phrase says what you want?")).toBeVisible();
  expect(hasButton("Now find it"), "the smoothie was never ordered").toBe(false);
  expect(text()).toContain("tea, iced, one, glass");
  expect(choices().map(({ textContent }) => textContent.includes(", "))).toEqual([true, true]);
  expect(opened.left).toBe(0);
});

test("from the second talk on the phrases come after the line was said from memory", async () => {
  await open({ last: before });
  await expect.element(page.getByText("Say one of these from memory.")).toBeVisible();
  expect(text()).not.toContain("chaa");
  await press("Now find it");
  expect(text()).toContain("chaa");
});

test.each([
  ["toGo", undefined, "Would you like a bag?", "to go, without a bag"],
  ["toGo", third, "Would you like a bag?", "to go, without a bag"],
  ["noBag", undefined, "Would you like a bag?", "without a bag"],
  ["noBag", third, "Would you like a receipt?", "without a bag, without a receipt"],
  ["lessSweet", third, "Less sweet, right?", "less sweet"],
] as const)(
  "the wish %s after the talk %j leads to “%s”, and the end says what the Learner got",
  async (wish, last, asked, got) => {
    const opened = await open(last && { last });
    const headings: (string | undefined)[] = [];
    for (let step = 0; step < 50 && heading() !== "Your drink is paid for."; step += 1) {
      await stumbleOn(opened, "male", wish);
      headings.push(heading());
    }
    expect(headings).toContain(asked);
    expect(headings).toContain(last === undefined ? "I only take cash." : "Yes, you can.");
    const pays = last === undefined ? "in cash" : "by card";
    expect(text()).toMatch(
      new RegExp(
        `${got}, \\d+ baht, ${pays}\\. You understood 0 of ${last === undefined ? 3 : 4} answers\\.`,
        "u",
      ),
    );
  },
);

test("in the second talk the Learner chats, and the seller asks where they come from", async () => {
  const opened = await open({ last: before, countryId: "from-germany" });
  const germany = countries.find(({ id }) => id === "from-germany");
  if (germany === undefined) throw new Error("no line for Germany");
  await reach(opened, "Talk a little while you wait. You decide.");
  expect(text()).toMatch(/hot/);
  await choose(lines.onHoliday.lines.male);
  await press("I said it");
  await startSound(opened);
  await hear(opened);
  await press("Your country");
  expect(heading()).toBe("Where are you from?");
  await hear(opened);
  await expectGoal("Say where you come from.");
  expect(choices()).toHaveLength(3);
  await choose(germany.lines.male);
  await press("I said it");
  await startSound(opened);
  await hear(opened);
  await press("If you like Thailand");
  expect(heading()).toBe("Do you like Thailand?");
  await hear(opened);
  await expectGoal("You like it here. Say so.");
  await choose(lines.likeIt.lines.male);
  await press("I said it");
  expect(heading()).toBe("I'm so glad!");
  await hear(opened);
  expect(text()).toContain("Your drink is ready. Ask the price.");
});

test("in the third talk the first drink is gone, so the Learner orders the other one", async () => {
  const opened = await open({ last: third });
  await press("Now find it");
  await choose(tea.card.lines.male);
  await press("Go on");
  await startSound(opened);
  await hear(opened);
  await press("No");
  expect(heading()).toBe("Sorry, we're out.");
  expect(pictures()).toBe(0);
  await hear(opened);
  expect(text()).toContain("Order the other drink.");
  expect(onStall()).toBe(1);
  await press("Now find it");
  await choose(mango.card.lines.male);
  await press("Go on");
  expect(pictures()).toBe(1);
});

test("the pictures of the drinks help to decide, and from the second talk on not to find the phrase", async () => {
  await open({ last: before });
  await expect.element(page.getByText("Say one of these from memory.")).toBeVisible();
  expect(pictures()).toBe(2);
  await press("Now find it");
  expect([choices().length, pictures()]).toEqual([2, 0]);
});

test("from the second talk on the Learner says thank you with one tap less, and then compares it with the voice", async () => {
  const opened = await open({ last: before });
  for (let step = 0; step < 50 && !text().includes("Thank the seller."); step += 1)
    await stumbleOn(opened, "male");
  await hear(opened);
  expect(text()).toContain("You have your drink. Thank the seller.Say it aloud, from memory.");
  await press("I said it");
  expect(heading()).toBe("Thank you.");
  expect(opened.audio.started.at(-1)).toBe(lines.thanks.lines.male.clip?.url);
  expect(text()).toContain("Compare yours with the voice.");
  expect(text()).not.toContain("Right.");
  await press("Go on");
  expect(heading()).toBe("Your drink is paid for.");
});

test("a wrong phrase sounds, says what it means and leaves the others open", async () => {
  const opened = await openAt("askPrice", {}, "find");
  const sounded = opened.audio.started.length;
  const [wrong] = choices().filter((one) => !one.textContent?.includes("tâo"));
  if (wrong === undefined) throw new Error("no wrong phrase");
  await act(() => wrong.click());
  expect(opened.audio.started).toHaveLength(sounded + 1);
  const status = document.querySelector('main [role="status"]')?.textContent;
  expect(status).toMatch(/^Not now\. That one says “.+”$/u);
  expect(wrong.ariaDisabled).toBe("true");
  await act(() => wrong.click());
  expect(opened.audio.started).toHaveLength(sounded + 1);
  expect(choices().filter(({ ariaDisabled }) => ariaDisabled !== "true")).toHaveLength(2);
  await choose(lines.askPrice.lines.male);
  expect(heading()).toBe("How much is this?");
});

test("a woman hears her own lines in her voice, and a man answers", async () => {
  const opened = await open({ voice: "female" });
  await press("Go to the stall");
  await choose(tea.card.lines.female);
  expect(text()).toContain("kâ");
  expect(opened.audio.started.at(-1)).toBe(tea.card.lines.female.clip?.url);
  await press("I said it");
  expect(opened.audio.started.at(-1)).toBe(lines.gotIt.lines.male.clip?.url);
});

test("the talk never goes on by itself: each line waits for the same button", async () => {
  const opened = await openAt("askPrice");
  await hear(opened);
  await glide(opened.motion, 10_000);
  expect(heading()).toBe("How much is this?");
  expect(text()).toContain("Right. Say it aloud with the voice.");
  await press("I said it");
  expect(heading()).toBe("Listen.");
});

test("a choice under a resting mouse looks like the others", async () => {
  await page.viewport(1280, 800);
  await open({ isWide: true });
  await press("Go to the stall");
  const [first, second] = choices();
  if (first === undefined || second === undefined) throw new Error("no choices");
  await userEvent.hover(first);
  expect(first.matches(":hover")).toBe(true);
  expect(getComputedStyle(first).backgroundColor).toBe(getComputedStyle(second).backgroundColor);
});

test("the choices wait for the whole answer, and the two help phrases make the seller say it again", async () => {
  const opened = await openAt("askPrice");
  await press("I said it");
  await startSound(opened);
  const price = priceThatSounds(opened);
  const { url } = price.card.lines.female.clip ?? {};
  await press(`${price.baht} baht`);
  expect(heading()).toBe("Listen.");
  await hear(opened);
  await press(/Sorry, what was that/);
  expect(opened.audio.started.at(-1)).toBe(lines.again.lines.male.clip?.url);
  expect(text()).toContain("You: Sorry, what was that?");
  await press(`${price.baht} baht`);
  expect(heading()).toBe("Listen.");
  await hear(opened);
  expect([opened.audio.started.at(-1), opened.audio.speed]).toEqual([url, 1]);
  await hear(opened);
  await press(/Please speak a bit slower/);
  expect(opened.audio.started.at(-1)).toBe(lines.slowly.lines.male.clip?.url);
  await hear(opened);
  expect(opened.audio.started.at(-1)).toBe(lines.moreSlowly.lines.female.clip?.url);
  expect(text()).toContain("Seller: I'll speak slower.");
  await hear(opened);
  expect([opened.audio.started.at(-1), opened.audio.speed]).toEqual([url, slowerRate]);
  await hear(opened);
  await press(`${price.baht} baht`);
  expect(heading()).toBe(price.card.meaning);
});

test("without a sound the talk goes on, and an answer that nobody heard is no mistake", async () => {
  const opened = await openAt("askPrice");
  await fail(opened);
  await expect.element(page.getByRole("alert")).toBeVisible();
  await glide(opened.motion, 6000);
  await press("I said it");
  await startSound(opened);
  await fail(opened);
  await expect.element(page.getByRole("alert")).toBeVisible();
  await press("Try again");
  await fail(opened);
  await press("Go on without it");
  expect(prices.map(({ card }) => card.meaning)).toContain(heading());
  expect(text()).not.toMatch(/Right\.|Not quite/);
  await fail(opened);
  await expectGoal("How would you like to pay? You decide.");
});

test("an answer that a call cuts off can be heard again or left out", async () => {
  const opened = await openAt("askPrice");
  await press("I said it");
  await startSound(opened);
  await cutOff(opened);
  await expect.element(page.getByText("The sound stopped before the end.")).toBeVisible();
  expect(choices()).toEqual([]);
  await press("Try again");
  expect(hasButton("Try again")).toBe(false);
  await expect.element(page.getByText("What does it cost?")).toHaveFocus();
  await cutOff(opened);
  await press("Go on without it");
  expect(text()).not.toMatch(/Right\.|Not quite/);
});

test("an answer that was heard once stays open to pick when a call cuts off the next time", async () => {
  const opened = await openAt("askPrice");
  await press("I said it");
  await startSound(opened);
  const { baht, card } = priceThatSounds(opened);
  await hear(opened);
  await press(/Sorry, what was that/);
  await hear(opened);
  await cutOff(opened);
  await press(`${baht} baht`);
  expect(heading()).toBe(card.meaning);
});

test("without a sound Enter tries again, and no key picks an answer", async () => {
  await page.viewport(1280, 800);
  const opened = await openAt("askPrice", { isWide: true });
  await press("I said it");
  await startSound(opened);
  await hear(opened);
  await press(/Sorry, what was that/);
  await hear(opened);
  await fail(opened);
  await key("1");
  expect(heading()).toBe("Listen.");
  const sounded = opened.audio.started.length;
  await key("Enter");
  expect(opened.audio.started).toHaveLength(sounded + 1);
});

test("the second tap of a double tap presses nothing on the next page", async () => {
  await open({ last: before });
  await press("Now find it", 2);
  expect(hasButton("Now find it")).toBe(true);
  await press("Now find it");
  await choose(tea.card.lines.male, 2);
  expect(hasButton("Go on")).toBe(false);
  await choose(tea.card.lines.male);
  await press("Go on", 2);
  expect(hasButton("Go on")).toBe(true);
});

test("the focus goes to the goal once the phrases show", async () => {
  await open({ last: before });
  await press("Now find it");
  await expect.element(page.getByText("What would you like to drink? You decide.")).toHaveFocus();
});

test("each page names the line that the talk is at", async () => {
  const opened = await openAt("askPrice");
  expect(document.body.textContent).toContain("Line 3 of 6");
  await press("I said it");
  expect(document.body.textContent).toContain("Line 3 of 6");
  await startSound(opened);
  await hear(opened);
  await press("20 baht");
  expect(document.body.textContent).toContain("Line 4 of 6");
});

test("on a desktop the whole talk works with the keys", async () => {
  await page.viewport(1280, 800);
  const opened = await open({ isWide: true });
  await key("Enter");
  await key(placeOf(tea.card.lines.male));
  await key("Enter");
  await hear(opened);
  await key(placeOf(lines.toGo.lines.male));
  await key("Enter");
  await hear(opened);
  await key(placeOf(lines.askPrice.lines.male));
  await key("Enter");
  await startSound(opened);
  const { baht, card } = priceThatSounds(opened);
  await key("1");
  expect(heading()).toBe("Listen.");
  await hear(opened);
  const sounded = opened.audio.started.length;
  await glide(opened.motion, 600);
  await key(" ");
  expect(opened.audio.started).toHaveLength(sounded + 1);
  await startSound(opened);
  await hear(opened);
  await key(`${prices.findIndex((price) => price.baht === baht) + 1}`);
  expect(heading()).toBe(card.meaning);
  await key("Escape");
  expect(opened.left).toBe(1);
});

test.for([
  { width: 320, height: 568, zoom: 1, voice: "male" },
  { width: 320, height: 568, zoom: 1, voice: "male", last: before },
  { width: 320, height: 568, zoom: 1, voice: "female", last: third },
  { width: 320, height: 568, zoom: 1, voice: "male", last: onlyTea },
  { width: 1280, height: 800, zoom: 1, voice: "male", last: before },
  { width: 1280, height: 800, zoom: 1, voice: "male", last: third },
  { width: 320, height: 568, zoom: 1, voice: "female" },
  { width: 390, height: 844, zoom: 1, voice: "female" },
  { width: 1024, height: 600, zoom: 1, voice: "male" },
  { width: 1280, height: 800, zoom: 1, voice: "female" },
  { width: 320, height: 568, zoom: 1, voice: "female", last: before, number: 0.7 },
  { width: 1280, height: 800, zoom: 1, voice: "female", last: before, number: 0.7 },
  { width: 390, height: 844, zoom: 1, grown: 1.3, voice: "female", last: before },
  { width: 320, height: 568, zoom: 1, grown: 1.3, voice: "male", last: third },
  { width: 320, height: 640, zoom: 2, voice: "female" },
  { width: 1280, height: 800, zoom: 2, voice: "male" },
] as const)(
  "at $width x $height with text at $zoom and $grown every page of the talk of a $voice after $last.visits talks with $number fits",
  async ({ width, height, zoom, grown = 1, voice, last, number }) => {
    await page.viewport(width, height);
    if (zoom > 1) await zoomText(zoom);
    growText(grown);
    const opened = await open({ voice, isWide: width >= 1024, last, number });
    const seen: (string | undefined)[] = [];
    for (let step = 0; step < 60; step += 1) {
      const main = page.getByRole("main").element();
      await settle(main);
      expectTextInside(main);
      expectNoHorizontalOverflow(main);
      expectReadable(main, "h1, [data-slot='answer-words'] *");
      expectTargets(main);
      const { scrollHeight } = document.documentElement;
      expect([heading(), zoom * grown === 1 ? scrollHeight : height]).toEqual([heading(), height]);
      seen.push(heading());
      if (heading() === "Your drink is paid for.") break;
      await stumbleOn(opened, voice);
    }
    expect(seen.at(-1)).toBe("Your drink is paid for.");
    expect(boxOf(button("Done")).width).toBeGreaterThan(80);
    expect(text()).toContain("Next time ");
  },
);

interface Setup {
  readonly voice?: Voice;
  readonly last?: LastVisit | undefined;
  readonly countryId?: string;
  readonly isWide?: boolean;
  readonly motion?: FakeRideMotion;
  /** The number that mixes the choices. With a high one the seller takes no cards in a later talk. */
  readonly number?: number | undefined;
}

interface Opened {
  readonly audio: FakeAudioPlayer;
  readonly motion: FakeRideMotion;
  readonly visits: ReturnType<typeof createStallVisits>;
  left: number;
}

async function open({
  voice = "male",
  last,
  countryId,
  isWide = false,
  motion = new FakeRideMotion(),
  number = 0.35,
}: Setup = {}): Promise<Opened> {
  const audio = new FakeAudioPlayer();
  const storage = mapStorage();
  const visits = createStallVisits(() => storage);
  if (last !== undefined) visits.finished(last);
  const opened: Opened = { audio, motion, visits, left: 0 };
  mountPaths({
    initialPath: "/",
    routes: [
      {
        path: "/",
        component: () => (
          <StallTalk
            talk={talk}
            met={everything}
            countryId={countryId}
            visits={visits}
            voice={voice}
            random={() => number}
            audio={audio}
            motion={motion}
            isWide={isWide}
            onLeave={() => (opened.left += 1)}
          />
        ),
      },
    ],
  });
  await expect.element(page.getByRole("main")).toBeVisible();
  return opened;
}

/** Opens the first talk where the Learner finds the line, or says it while its clip begins. */
async function openAt(
  line: "askPrice",
  setup: Setup = {},
  at: "find" | "say" = "say",
): Promise<Opened> {
  const opened = await open(setup);
  await press("Go to the stall");
  for (const said of [tea.card, lines.toGo]) {
    await choose(said.lines.male);
    await press("I said it");
    await hear(opened);
  }
  if (at === "say") await choose(lines[line].lines.male);
  return opened;
}

/** Goes on as a Learner who first takes every wrong phrase and misses every answer, because then the page is fullest. */
async function stumbleOn(
  opened: Opened,
  voice: Voice,
  wish: "lessSweet" | "toGo" | "noBag" = "toGo",
): Promise<void> {
  const next = ["Go to the stall", "Now find it", "I said it", "Go on"].find(hasButton);
  if (next !== undefined) return press(next);
  if (heading() === "Listen.") {
    await startSound(opened);
    await hear(opened);
    return press(wrongAnswer(opened));
  }
  if (choices().length === 0) return hear(opened);
  const goal = document.querySelector('main [role="group"]')?.ariaLabel ?? "";
  const [, ...ids] = goals.find(([start]) => goal.startsWith(start)) ?? [];
  const fits = goal.startsWith("Tell") ? [lines[wish]] : ids.map((id) => lines[id]);
  const rights = [
    ...fits,
    ...(goal.startsWith("What would") ? drinks : []).map(({ card }) => card),
  ];
  if (goal.startsWith("Order the other")) rights.push(mango.card);
  if (goal.startsWith("Choose a country")) rights.push(...countries.slice(0, 1));
  const spellings = rights.map((card) => spelling(card.lines[voice]));
  const wrong = isOpen(goal)
    ? undefined
    : choices().find(
        (one) => one.ariaDisabled !== "true" && !spellings.includes(spelled(one) ?? ""),
      );
  const [right] = rights;
  if (right === undefined) throw new Error(`no line for ${goal}`);
  return wrong === undefined ? choose(right.lines[voice]) : act(() => wrong.click());
}

/** Plays the talk without a mistake that matters until this goal is open. */
async function reach(opened: Opened, goal: string): Promise<void> {
  for (let step = 0; step < 40; step += 1) {
    const isOpenNow = document.querySelector('main [role="group"]')?.ariaLabel === goal;
    if (isOpenNow && choices().length > 0) return;
    await stumbleOn(opened, "male");
  }
  throw new Error(`the talk never came to ${goal}`);
}

/** Whether every phrase of the page fits. */
function isOpen(goal: string): boolean {
  return ["What would", "Tell the seller one more", "Talk a little", "Choose a country"].some(
    (start) => goal.startsWith(start),
  );
}

function wrongAnswer(opened: Opened): string {
  const sounded = opened.audio.started.at(-1);
  const says = ({ lines: spoken }: ConversationCard) =>
    Object.values(spoken).some(({ clip }) => clip?.url === sounded);
  if (hasButton("Yes")) return says(lines.cardIsFine) ? "No" : "Yes";
  if (hasButton("Your name")) return "Your name";
  if (hasButton("What you do")) return "What you do";
  if (hasButton("It will rain")) return "You are good";
  if (hasButton("A bag")) return says(lines.isLessSweet) ? "A bag" : "Less sugar";
  const right = `${priceThatSounds(opened).baht} baht`;
  return (
    buttons()
      .map(nameOf)
      .find((name) => name.endsWith(" baht") && name !== right) ?? right
  );
}

const goals = [
  ["What would you like to drink"],
  ["Tell the seller one more"],
  ["Order the other"],
  ["Talk a little", "onHoliday"],
  ["Choose a country"],
  ["You like it here", "likeIt"],
  ["Your drink is ready", "askPrice"],
  ["How would you like to pay", "askToPay", "payCash"],
  ["That is no problem", "noWorries"],
  ["That is what you asked", "right"],
  ["You do not want a bag", "noBag"],
  ["Do you want a bag", "noBag", "yes"],
  ["Do you want a receipt", "no", "yes"],
  ["You have your drink", "thanks"],
] as const;

/** Lets the clip end. */
async function hear({ audio, motion }: Opened): Promise<void> {
  await act(() => audio.finish());
  await glide(motion, 50);
}

/** The seller begins a moment after the page opens. */
async function startSound({ motion }: Opened): Promise<void> {
  await glide(motion, 800);
}

async function fail({ audio }: Opened): Promise<void> {
  await act(() => audio.fail(new ClipPlaybackError("no signal")));
}

/** Something outside the app stops the clip. */
async function cutOff({ audio }: Opened): Promise<void> {
  await act(() => audio.fail(new Error("stopped")));
}

function priceThatSounds({ audio }: Opened): StallPrice {
  const played = audio.started.toReversed();
  const price = played
    .map((url) =>
      prices.find(({ card }) => Object.values(card.lines).some(({ clip }) => clip?.url === url)),
    )
    .find((one) => one !== undefined);
  if (price === undefined) throw new Error("no price sounds");
  return price;
}

async function press(name: string | RegExp, tap = 1): Promise<void> {
  await act(() => tapOn(button(name), tap));
}

/** `tap` is 2 for the second tap of a double tap. */
function tapOn(one: HTMLElement, tap: number): void {
  one.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: tap }));
}

function button(name: string | RegExp): HTMLElement {
  const found = buttons().find((one) => isCalled(one, name));
  if (found === undefined) throw new Error(`no button ${name}, only ${buttons().map(nameOf)}`);
  return found;
}

function hasButton(name: string): boolean {
  return buttons().some((one) => isCalled(one, name));
}

function buttons(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>("main button")];
}

function isCalled(one: HTMLElement, name: string | RegExp): boolean {
  return typeof name === "string" ? nameOf(one) === name : name.test(nameOf(one));
}

/** The name without the key beside it. */
function nameOf(one: HTMLElement): string {
  const hint = one.querySelector("kbd")?.textContent ?? "";
  const words = one.ariaLabel ?? one.textContent ?? "";
  return hint !== "" && words.endsWith(hint) ? words.slice(0, -hint.length) : words;
}

/** The phrases to choose from. */
function choices(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('main [role="group"] button')].filter((one) =>
    one.checkVisibility({ visibilityProperty: true }),
  );
}

async function choose(line: WordLine, tap = 1): Promise<void> {
  const found = choices().find((one) => spelled(one) === spelling(line));
  if (found === undefined) throw new Error(`no choice ${spelling(line)}`);
  await act(() => tapOn(found, tap));
}

/** The key that picks the line. */
function placeOf(line: WordLine): string {
  return `${choices().findIndex((one) => spelled(one) === spelling(line)) + 1}`;
}

function spelled(one: Element): string | null | undefined {
  return one.querySelector(".font-sound")?.textContent;
}

function spelling({ syllables }: WordLine): string {
  return syllables
    .map(({ soundSpelling, joinsNext }) => `${soundSpelling}${joinsNext ? "-" : ""}`)
    .join("");
}

/** How many drinks stand on the picture of the stall. */
function onStall(): number {
  return document.querySelectorAll('main [data-slot="stall-picture"] [data-drink]').length;
}

/** How many pictures of drinks the page shows. */
function pictures(): number {
  return [...document.querySelectorAll('main [data-slot="dish-picture"]')].filter((one) =>
    one.checkVisibility(),
  ).length;
}

function heading(): string | undefined {
  return document.querySelector("main h1")?.textContent ?? undefined;
}

function text(): string {
  return document.querySelector("main")?.textContent ?? "";
}

async function expectGoal(goal: string): Promise<void> {
  await expect.element(page.getByRole("group", { name: goal })).toBeVisible();
}
