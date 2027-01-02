import type { WordLine } from "@streetthai/content";
import { momentNow } from "@streetthai/talk";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { quietPartOf } from "../src/audio/quiet-part.ts";
import { asToFamily } from "../src/features/talk-page/family-line.ts";
import { talkRecordKey } from "../src/features/talk-page/talk-record-key.ts";
import { useTalkPage } from "./talk-harness.tsx";
import { OpenTalk } from "./talk-page-harness.tsx";
import { TalkPhone } from "./talk-phone.ts";
import { walkTo, walkToTheEnd, wordsOfScreen } from "./talk-walker.ts";

useTalkPage();

const polite: WordLine = {
  thai: "ไปพรุ่งนี้ครับ",
  particle: "kráp",
  syllables: [
    { soundSpelling: "bpai", tone: "mid", joinsNext: false },
    { soundSpelling: "prûng", tone: "falling", joinsNext: true },
    { soundSpelling: "níi", tone: "high", joinsNext: false },
    { soundSpelling: "kráp", tone: "high", joinsNext: false },
  ],
  clip: {
    url: "/clips/tomorrow.mp3",
    source: "preview",
    timing: { starts: [0, 0.3, 0.6, 0.9], ends: [0.3, 0.6, 0.85, 1.2], length: 1.4 },
  },
};

test("somebody says a line to their family without the polite word, in writing and aloud", () => {
  const line = asToFamily(polite);
  expect(line.syllables.map(({ soundSpelling }) => soundSpelling)).toEqual([
    "bpai",
    "prûng",
    "níi",
  ]);
  expect(line.thai).toBe("ไปพรุ่งนี้");
  expect(line.clip?.timing?.ends).toEqual([0.3, 0.6, 0.85]);
  expect(quietPartOf(line.clip?.url ?? "")).toEqual({ from: 0.85, to: 1.4 });
});

test("a recording without measured times stays whole, in writing too", () => {
  const unmeasured: WordLine = {
    ...polite,
    clip: { url: "/clips/tomorrow.mp3", source: "preview" },
  };
  expect(asToFamily(unmeasured)).toBe(unmeasured);
});

/** Everybody who speaks in the visit of this phone now speaks to their own family. */
function speaksToFamily(phone: TalkPhone): void {
  const stored = phone.local.get(talkRecordKey) ?? "";
  const changed = stored.replaceAll('"is":"voice"', '"is":"voice","isToFamily":true');
  expect(changed).not.toBe(stored);
  phone.local.set(talkRecordKey, changed);
}

const politeWord = /kráp|kâ|ká/;

test("the card of somebody on the phone with their family neither shows nor plays the polite word", async () => {
  const phone = new TalkPhone();
  const first = new OpenTalk({ phone, evening: 4 });
  first.talk.switches.writeVoices.set(true);
  await first.start(3);
  await walkTo(first, () => politeWord.test(spokenOn(first)));
  first.close();
  speaksToFamily(phone);

  const talk = new OpenTalk({ phone, evening: 4 });
  await talk.press(/^Go on/);
  await talk.press("Play");
  expect(spokenOn(talk)).not.toBe("");
  expect(spokenOn(talk)).not.toMatch(politeWord);
  expect(quietPartOf(talk.audio.started.at(-1) ?? "")).toBeDefined();
});

function spokenOn({ container }: OpenTalk): string {
  const card = container.querySelector('[data-slot="speaker-card"]');
  return [...(card?.querySelectorAll(".font-sound") ?? [])]
    .map((line) => line.textContent)
    .join(" ");
}

/** The sentences with a short form that came on a screen of this height, and the words that stood there. */
async function toldInTwoForms(height: number) {
  await page.viewport(360, height);
  const talk = new OpenTalk({ evening: 20 });
  await talk.start(6);
  const seen: TwoForms[] = [];
  await walkToTheEnd(talk, undefined, () => {
    for (const one of momentNow(talk.talk.store.read())?.told ?? []) {
      if (one.is !== "sentence" || one.brief === undefined) continue;
      seen.push({ words: wordsOfScreen(talk), text: one.text, brief: one.brief });
    }
  });
  expect(seen).not.toEqual([]);
  return seen;
}

interface TwoForms {
  readonly words: string;
  readonly text: string;
  readonly brief: string;
}

test("a low phone tells the story in fewer words", async () => {
  for (const { words, text, brief } of await toldInTwoForms(640)) {
    expect(words).toContain(brief);
    expect(words).not.toContain(text);
  }
});

test("a phone with more room tells it in full", async () => {
  for (const { words, text } of await toldInTwoForms(844)) expect(words).toContain(text);
});
