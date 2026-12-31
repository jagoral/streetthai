import { afterEach, expect, test } from "vitest";
import { renderNativePage, type NativePageData } from "../page.ts";

type Card = NativePageData["topics"][number]["items"][number];

interface Answer {
  readonly id: string;
}

const syllable = { soundSpelling: "jɔ̀ɔt", tone: "low" } as const;
const clip = (name: string) => `https://audio.example/${name}.mp3`;
const spoken = { thai: "จอด", words: [[syllable]], wordMeanings: ["stop"] };
const stop: Card = {
  id: "stop",
  textHash: "a".repeat(64),
  meaning: "Stop here <b>now</b>",
  saidWhen: { en: "the driver is close", th: "ใกล้ถึงแล้ว" },
  tip: "Say it early.",
  lines: [
    {
      ...spoken,
      voices: [
        { voice: "male", clip: clip("man") },
        { voice: "female", clip: clip("woman") },
      ],
    },
  ],
  replies: [
    { meaning: "Here?", lines: [{ ...spoken, voices: [{ voice: "male", clip: clip("reply") }] }] },
  ],
  replyMeaningsHash: "b".repeat(64),
  questions: [],
  listenFor: [],
  toneQuestions: [{ en: "Is this tone right?", th: "ใช่ไหม" }],
};
const go: Card = { ...stop, id: "go", meaning: "Go", replies: [], replyMeaningsHash: null };
const frames: HTMLIFrameElement[] = [];

afterEach(() => {
  for (const frame of frames.splice(0)) frame.remove();
  localStorage.clear();
});

test("one click on Correct answers a card and shows the next", async () => {
  const page = await started([stop, go]);
  expect(shown(page)).toBe("stop");
  expect(page.querySelector("article h2")?.textContent).toBe("Stop here <b>now</b>");
  expect(page.querySelector(".when")?.textContent).toBe("Said when: the driver is close");
  click(page, "#correct");
  expect(shown(page)).toBe("go");
  click(page, "#correct");
  expect(shown(page)).toBeUndefined();
  expect(answers(page)).toMatchObject([{ id: "stop", note: null }, { id: "go" }]);
});

test("somebody who does not read Sound Spelling never confirms it", async () => {
  const page = await started([stop]);
  expect(page.body.querySelector(".sound")).toBeNull();
  expect(page.querySelector("article")?.textContent).not.toContain("Is this tone right?");
  click(page, "#correct");
  expect(answers(page)).toMatchObject([
    { marks: { thai: "ok", soundSpelling: "unread", tip: "ok" }, replyMeanings: null, clips: [] },
  ]);
});

test("somebody who reads it sees it and confirms it", async () => {
  const page = await started([stop], { spelling: true });
  expect(page.querySelector(".sound")?.textContent).toContain("jɔ̀ɔt");
  expect(page.querySelector("article")?.textContent).toContain("Is this tone right?");
  click(page, "#correct");
  expect(answers(page)).toMatchObject([
    { marks: { soundSpelling: "ok" }, replyMeanings: { hash: stop.replyMeaningsHash, mark: "ok" } },
  ]);
});

test("says what is wrong with each part, and how it should be", async () => {
  const page = await started([stop], { spelling: true });
  click(page, "#wrong");
  click(page, "#save");
  expect(page.querySelector("#problem")?.textContent).toBe("Choose what is wrong.");
  click(page, "[data-kind=say] > button");
  click(page, "#save");
  expect(page.querySelector("#problem")?.textContent).toBe("Write how you would say it.");
  click(page, "[data-kind=say] .choices button");
  write(page, "[data-kind=say] textarea", "หยุด");
  click(page, "[data-kind=clip] > button");
  click(page, `[data-clip="${clip("woman")}"]`);
  click(page, "[data-kind=clip] .choices button");
  click(page, "[data-kind=spell] > button");
  click(page, ".pick");
  click(page, "[data-kind=spell] .choices button:nth-of-type(3)");
  click(page, "#save");
  expect(answers(page)).toMatchObject([
    {
      marks: { thai: "no", soundSpelling: "no", tip: "ok" },
      clips: [{ url: clip("woman"), mark: "no" }],
      note: [
        "Say instead (phrase): หยุด",
        "Recording (The phrase, woman): Wrong tone",
        "Sound Spelling (phrase, syllable 1): jɔ̀ɔt → Falling",
      ].join("\n"),
    },
  ]);
});

test("a comment on a correct card refuses nothing", async () => {
  const page = await started([stop]);
  click(page, "#wrong");
  click(page, "[data-kind=note] > button");
  write(page, "[data-kind=note] textarea", "Lovely.");
  click(page, "#save");
  expect(answers(page)).toMatchObject([{ marks: { thai: "ok" }, note: "Comment: Lovely." }]);
});

test("counts a recording only when it was heard to the end", async () => {
  const page = await started([stop], { start: "#silent" });
  click(page, `[data-url="${clip("man")}"]`);
  page.querySelector("#player")?.dispatchEvent(new Event("ended"));
  click(page, `[data-url="${clip("reply")}"]`);
  click(page, "#correct");
  expect(answers(page)).toMatchObject([{ clips: [{ url: clip("man"), mark: "ok" }] }]);
});

test("a round has ten cards, and the next one brings others", async () => {
  const many = Array.from({ length: 14 }, (_, index) => ({ ...go, id: `go-${index}` }));
  const page = await started(many);
  for (let done = 0; done < 10; done += 1) click(page, "#correct");
  expect(shown(page)).toBeUndefined();
  click(page, "#next-set");
  for (let done = 0; done < 4; done += 1) click(page, "#correct");
  expect(page.querySelector("#next-set")).toBeNull();
  expect(answers(page)).toHaveLength(14);
});

test("answers outlive the page, and only a changed card is asked again", async () => {
  click(await started([stop, go]), "#correct");
  const page = await started([stop, { ...go, textHash: "c".repeat(64) }]);
  expect(shown(page)).toBe("go");
  expect(answers(page).map(({ id }) => id)).toEqual(["stop"]);
  expect(answers(await started([go])).map(({ id }) => id)).toEqual(["stop"]);
});

test("asks what to listen for only when somebody can hear it", async () => {
  const heard = { ...stop, listenFor: [{ en: "Is every tone right?", th: "ถูกไหม" }] };
  const loud = await started([heard]);
  expect(loud.querySelector("article")?.textContent).toContain("Is every tone right?");
  expect(loud.querySelector("#correct")?.textContent).toBe("Yes, correct");
  localStorage.clear();
  const silent = await started([heard], { start: "#silent" });
  expect(silent.querySelector("article")?.textContent).not.toContain("Is every tone right?");
  expect(silent.querySelector(".play.on")).toBeNull();
});

test("an unfinished report survives Cancel and a reload, and is not sent as Correct by Enter", async () => {
  const first = await started([stop, go]);
  click(first, "#wrong");
  click(first, "[data-kind=say] > button");
  write(first, "[data-kind=say] textarea", "หยุด");
  click(first, ".actions .no");
  expect(first.querySelector(".actions .main")?.textContent).toBe("Finish what you began");
  const page = await started([stop, go]);
  click(page, ".actions .main");
  expect(page.querySelector<HTMLTextAreaElement>("[data-kind=say] textarea")?.value).toBe("หยุด");
  click(page, "#save");
  expect(answers(page)).toMatchObject([{ note: "Say instead (phrase): หยุด" }]);
});

test("Enter on a card marked wrong opens its report and keeps it", async () => {
  const page = await started([stop, go], { start: "#silent" });
  click(page, "#wrong");
  click(page, "[data-kind=say] > button");
  write(page, "[data-kind=say] textarea", "หยุด");
  click(page, "#save");
  click(page, ".actions .quiet");
  click(page, ".actions .no");
  click(page, ".actions .main");
  expect(page.querySelector<HTMLTextAreaElement>("[data-kind=say] textarea")?.value).toBe("หยุด");
  expect(answers(page)).toMatchObject([{ note: "Say instead (phrase): หยุด" }]);
});

test("a report about a replaced recording is dropped, and never becomes an approval", async () => {
  const first = await started([stop]);
  click(first, "#wrong");
  click(first, "[data-kind=clip] > button");
  click(first, `[data-clip="${clip("woman")}"]`);
  const voices = [{ voice: "female", clip: clip("woman-again") }] as const;
  const page = await started([{ ...stop, lines: [{ ...spoken, voices }] }]);
  expect(page.querySelector(".actions .main")?.textContent).toBe("Correct");
});

test("two people in one browser keep their own answers", async () => {
  click(await started([stop, go]), "#correct");
  const second = await started([stop, go], { reader: "Som" });
  click(second, "#not-mine");
  expect(shown(second)).toBeDefined();
  const first = await started([stop, go], { reader: "AB" });
  click(first, "#correct");
  expect(first.querySelector("dialog")).toBeNull();
  expect(answers(first)).toHaveLength(2);
});

test("a recording that ends after the answer approves nothing", async () => {
  const page = await started([stop, go], { start: "#silent" });
  click(page, "#correct");
  click(page, ".actions .quiet");
  click(page, `[data-url="${clip("man")}"]`);
  page.querySelector("#player")?.dispatchEvent(new Event("ended"));
  expect(answers(page)).toMatchObject([{ clips: [] }]);
});

test("the focus follows the reader, for a keyboard and a screen reader", async () => {
  const page = await started([stop, go], { spelling: true });
  expect(page.activeElement?.tagName).toBe("H2");
  click(page, "#wrong");
  click(page, "[data-kind=spell] > button");
  page.querySelector<HTMLElement>(".pick")?.focus();
  click(page, ".pick");
  expect(page.activeElement?.className).toContain("pick");
  click(page, "#save");
  expect(page.querySelector("#problem")?.textContent).toContain("Choose how each marked syllable");
});

test("fits a phone without scrolling sideways", async () => {
  const page = await started([stop], { spelling: true }, 360);
  click(page, "#wrong");
  click(page, "[data-kind=clip] > button");
  click(page, "[data-kind=spell] > button");
  expect(page.documentElement.scrollWidth).toBeLessThanOrEqual(360);
});

async function started(
  items: readonly Card[],
  { spelling = false, start = "button[type=submit]", reader = "AB" } = {},
  width = 900,
): Promise<Document> {
  const frame = document.createElement("iframe");
  frames.push(frame);
  frame.width = String(width);
  frame.srcdoc = renderNativePage({
    topics: [{ id: "taxi", title: { en: "Taxi", th: "แท็กซี่" }, isFree: true, items }],
  });
  const loaded = new Promise((resolve) => frame.addEventListener("load", resolve, { once: true }));
  document.body.append(frame);
  await loaded;
  if (frame.contentDocument === null) throw new TypeError("the page did not load");
  const page = frame.contentDocument;
  write(page, "#reader", reader);
  if (spelling) click(page, "#spelling");
  click(page, start);
  return page;
}

function shown(page: Document): string | undefined {
  return page.querySelector<HTMLElement>("article")?.dataset["id"];
}

function click(page: Document, selector: string): void {
  const target = page.querySelector<HTMLElement>(selector);
  if (target === null) throw new TypeError(`there is no ${selector}`);
  target.click();
}

function write(page: Document, selector: string, text: string): void {
  const input = page.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector);
  if (input === null) throw new TypeError(`there is no ${selector}`);
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

/** The answers in the file that the reader would send now. */
function answers(page: Document): readonly Answer[] {
  click(page, "#send");
  const file = page.querySelector<HTMLElement>("#download")?.dataset["file"];
  if (file === undefined) throw new TypeError("there is no file");
  return JSON.parse(file).verdicts;
}
