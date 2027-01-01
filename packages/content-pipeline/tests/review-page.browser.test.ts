import { afterEach, describe, expect, test } from "vitest";
import { renderReviewPage, type ReviewPageData } from "../page.ts";

type Entry = ReviewPageData["topics"][number]["items"][number];

const fingerprint = "f".repeat(64);
const syllable = { soundSpelling: "jɔ̀ɔt", tone: "low" } as const;
const line = { thai: "จอด", words: [[syllable]], wordMeanings: ["stop"] };
const stop: Entry = {
  id: "stop",
  textHash: "a".repeat(64),
  speaker: null,
  intent: "Ask the driver to stop.",
  isFree: true,
  state: "undecided",
  note: null,
  meaning: "Stop here <b>now</b>",
  tip: "Say it early.",
  cue: null,
  line,
  female: null,
  backTranslation: "Park here.",
  replies: [{ ...line, meaning: "Here?", backTranslation: "Here, right?" }],
  replyMeaningsHash: "b".repeat(64),
  review: "Passed with 14 of 14.",
  tones: [],
  native: "Good (AB, 2027-01-05)",
  proposal: null,
  mustBeRead: ["free"],
  old: ["Meaning: Halt", "He says: หยุด"],
  blockers: [],
};
const blocked: Entry = {
  ...stop,
  id: "blocked",
  blockers: ["The blind reviewer has not read it."],
};
const agreed: Entry = { ...stop, id: "agreed", state: "approved", old: null };
const frames: HTMLIFrameElement[] = [];

afterEach(() => {
  for (const frame of frames.splice(0)) frame.remove();
  localStorage.clear();
});

describe("the owner's page", () => {
  test("shows everything a decision needs, and prints markup as text", async () => {
    const page = await open([stop]);
    const article = page.querySelector("article");
    for (const shown of [
      "Stop here <b>now</b>",
      "จอด",
      "jɔ̀ɔt",
      "stop",
      "Park here.",
      "Here, right?",
      "Every tone follows from the letters.",
      "Good (AB, 2027-01-05)",
      "Halt",
      "หยุด",
    ]) {
      expect(article?.textContent).toContain(shown);
    }
    expect(article?.querySelector("b")).toBeNull();
  });

  test("shows a proposal to hold or cut, and decides nothing itself", async () => {
    const page = await open([{ ...stop, proposal: "Cut. Another card replaces it." }]);
    expect(page.querySelector("article")?.textContent).toContain("Cut. Another card replaces it.");
    expect(page.querySelector("#progress")?.textContent).toBe("0 of 1 marked");
  });

  test("keeps a proposal from the native speaker, who must judge the text alone", async () => {
    const proposed = { ...stop, proposal: "Cut. Another card replaces it." };
    const page = await open([proposed], { reader: "native" });
    expect(page.querySelector("article")?.textContent).not.toMatch(/Cut\.|Proposal/u);
  });

  test("exports only new decisions, with the page and the text they are about", async () => {
    const page = await open([stop, blocked, agreed]);
    expect(page.querySelector("#progress")?.textContent).toBe("1 of 3 marked");
    choose(page, "stop", "approve");
    choose(page, "blocked", "hold");
    expect(page.querySelector("#progress")?.textContent).toBe("3 of 3 marked");
    expect(exported(page)).toEqual({
      kind: "owner-decisions",
      page: fingerprint,
      date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      decisions: [
        { id: "stop", textHash: stop.textHash, decision: "approve", note: null },
        { id: "blocked", textHash: stop.textHash, decision: "hold", note: null },
      ],
    });
  });

  test("an item with a blocker cannot be approved, not even with the rest", async () => {
    const page = await open([stop, blocked]);
    expect(option(page, "blocked", "approve").disabled).toBe(true);
    page.querySelector<HTMLButtonElement>("[data-rest]")?.click();
    expect(option(page, "stop", "approve").checked).toBe(true);
    expect(page.querySelector("#progress")?.textContent).toBe("1 of 2 marked");
  });

  test("a change without a note is not exported", async () => {
    const page = await open([stop]);
    choose(page, "stop", "change");
    page.querySelector<HTMLButtonElement>("#export")?.click();
    expect(page.querySelector("#export-problem")?.textContent).toBe("Say what to change in: stop.");
    write(page, "[data-note]", "Shorter.");
    expect(exported(page)).toMatchObject({
      decisions: [{ decision: "change", note: "Shorter." }],
    });
  });

  test("a reload keeps what was marked, and a new page starts empty", async () => {
    choose(await open([stop]), "stop", "cut");
    expect(option(await open([stop]), "stop", "cut").checked).toBe(true);
    const next = await open([stop], { fingerprint: "e".repeat(64) });
    expect(option(next, "stop", "cut").checked).toBe(false);
  });

  test("can show only what is left", async () => {
    const page = await open([stop, agreed]);
    page.querySelector<HTMLInputElement>("#only-open")?.click();
    const shown = [...page.querySelectorAll("article")].filter((article) => !article.hidden);
    expect(shown.map((article) => article.dataset["id"])).toEqual(["stop"]);
  });
});

test("the native speaker marks each part and signs with initials", async () => {
  const page = await open([stop], { reader: "native" });
  for (const [part, value] of [
    ["thai", "ok"],
    ["soundSpelling", "no"],
    ["tip", "ok"],
    ["replyMeanings", "no"],
  ]) {
    expect(page.querySelector("#progress")?.textContent).toBe("0 of 1 marked");
    page.querySelector<HTMLInputElement>(`[data-part=${part}][value=${value}]`)?.click();
  }
  page.querySelector<HTMLButtonElement>("#export")?.click();
  expect(page.querySelector("#export-problem")?.textContent).toBe("Write your initials first.");
  write(page, "#reader", "AB");
  expect(exported(page)).toMatchObject({
    kind: "native-verdicts",
    reader: "AB",
    verdicts: [
      {
        id: "stop",
        marks: { thai: "ok", soundSpelling: "no", tip: "ok" },
        replyMeanings: { hash: stop.replyMeaningsHash, mark: "no" },
      },
    ],
  });
  const again = await open([stop], { reader: "native" });
  expect(again.querySelector("#progress")?.textContent).toBe("1 of 1 marked");
  expect(
    again.querySelector<HTMLInputElement>("[data-part=replyMeanings][value=no]")?.checked,
  ).toBe(true);
});

test("a card whose replies have no Word Meanings asks for no mark on them", async () => {
  const page = await open([{ ...stop, replyMeaningsHash: null }], { reader: "native" });
  expect(page.querySelector("[data-part=replyMeanings]")).toBeNull();
  page.querySelector<HTMLButtonElement>("[data-all-good]")?.click();
  write(page, "#reader", "AB");
  expect(exported(page)).toMatchObject({
    verdicts: [{ marks: { thai: "ok", soundSpelling: "ok", tip: "ok" }, replyMeanings: null }],
  });
});

test("one tap marks a whole card as good, and one part can still be changed", async () => {
  const page = await open([stop], { reader: "native" });
  page.querySelector<HTMLButtonElement>("[data-all-good]")?.click();
  expect(page.querySelector("#progress")?.textContent).toBe("1 of 1 marked");
  page.querySelector<HTMLInputElement>("[data-part=tip][value=no]")?.click();
  write(page, "#reader", "AB");
  expect(exported(page)).toMatchObject({
    verdicts: [{ id: "stop", marks: { thai: "ok", soundSpelling: "ok", tip: "no" } }],
  });
});

test("fits a phone without scrolling sideways", async () => {
  const page = await open([stop, blocked], {}, 360);
  expect(page.documentElement.scrollWidth).toBeLessThanOrEqual(360);
});

async function open(
  items: readonly Entry[],
  overrides: Partial<ReviewPageData> = {},
  width = 900,
): Promise<Document> {
  const frame = document.createElement("iframe");
  frames.push(frame);
  frame.width = String(width);
  frame.srcdoc = renderReviewPage({
    fingerprint,
    reader: "owner",
    topics: [{ id: "taxi", title: "Taxi", items }],
    ...overrides,
  });
  const loaded = new Promise((resolve) => frame.addEventListener("load", resolve, { once: true }));
  document.body.append(frame);
  await loaded;
  if (frame.contentDocument === null) throw new TypeError("the page did not load");
  return frame.contentDocument;
}

function option(page: Document, id: string, value: string): HTMLInputElement {
  const input = page.querySelector<HTMLInputElement>(`[data-id=${id}] input[value=${value}]`);
  if (input === null) throw new TypeError(`${id} cannot be marked ${value}`);
  return input;
}

function choose(page: Document, id: string, value: string): void {
  option(page, id, value).click();
}

function write(page: Document, selector: string, text: string): void {
  const input = page.querySelector<HTMLInputElement>(selector);
  if (input === null) throw new TypeError(`there is no ${selector}`);
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

function exported(page: Document): unknown {
  page.querySelector<HTMLButtonElement>("#export")?.click();
  expect(page.querySelector("#exported")?.hasAttribute("hidden")).toBe(false);
  return JSON.parse(page.querySelector<HTMLTextAreaElement>("#export-text")?.value ?? "");
}
