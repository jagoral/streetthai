import type { TalkLine } from "@streetthai/content";
import { assert, asyncProperty } from "fast-check";
import { expect, test } from "vitest";
import type { Told } from "../src/features/days/diary-entry.ts";
import { makeCopy, type CopySource } from "../src/features/days/make-copy.ts";
import { anyDiary, dayTold, DiaryPhone, personHeard, talkHeld } from "./diary-samples.ts";

const picture =
  '<svg><symbol id="picture" viewBox="0 0 72 64"><path d="M0 0h72v64z"/></symbol></svg>';

function lineOf(id: string, voice: "male" | "female"): TalkLine | undefined {
  if (id === "gone") return undefined;
  const clip = { url: `https://audio.test/${id}-${voice}.mp3`, source: "preview" } as const;
  const syllables = [
    { soundSpelling: "tá", tone: "high", joinsNext: true },
    { soundSpelling: "lee", tone: "mid", joinsNext: false },
    { soundSpelling: "kâ", tone: "falling", joinsNext: false },
  ] as const;
  const spoken = { thai: `ไทย ${id}`, syllables: [...syllables], clip };
  return { id, meaning: id, voice, access: "free", spoken };
}

const clipOf = (size: number) => new Blob([new Uint8Array(size)], { type: "audio/mpeg" });

function source(phone: DiaryPhone, changed: Partial<CopySource> = {}): CopySource {
  const diary = phone.start();
  return {
    entries: diary.read().entries,
    today: diary.today(),
    now: new Date(`${phone.day}T19:00:00`),
    voice: "female",
    lineOf,
    loadPicture: async (name) => (name === "gone" ? undefined : picture),
    pictureColours: ":root{--street-day:initial}",
    loadClip: async () => clipOf(300),
    ...changed,
  };
}

function phoneWith(...all: readonly Told[]): DiaryPhone {
  const phone = new DiaryPhone();
  const diary = phone.start();
  for (const told of all) diary.tell(told);
  return phone;
}

const daysOf = (phone: DiaryPhone) =>
  phone
    .start()
    .read()
    .entries.map(({ id }) => id)
    .toSorted();

const entriesOf = (phone: DiaryPhone) => JSON.stringify(phone.start().read().entries);

test("rule 14: a copy comes back whole on an empty phone, and opening it twice changes nothing", async () => {
  await assert(
    asyncProperty(anyDiary, async (all) => {
      const old = phoneWith(...all);
      const { html } = await makeCopy(source(old));
      const fresh = new DiaryPhone();
      const diary = fresh.start();
      const days = new Set(
        old
          .start()
          .read()
          .entries.map(({ day }) => day),
      ).size;
      expect(diary.openCopy(html)).toEqual({ isOpen: true, days });
      expect(entriesOf(fresh)).toBe(entriesOf(old));
      const kept = fresh.kept();
      expect(diary.openCopy(html)).toEqual({ isOpen: true, days });
      expect(fresh.kept()).toBe(kept);
    }),
    { seed: 20_270_102, numRuns: 100 },
  );
});

test("rule 14: a copy joins with the days that are here, and both phones end with the same days", async () => {
  await assert(
    asyncProperty(anyDiary, anyDiary, async (one, other) => {
      const [phone, laptop] = [phoneWith(...one), phoneWith(...other)];
      const all = [...new Set([...daysOf(phone), ...daysOf(laptop)])].toSorted();
      const copies = await Promise.all([phone, laptop].map((each) => makeCopy(source(each))));
      phone.start().openCopy(copies[1]?.html ?? "");
      laptop.start().openCopy(copies[0]?.html ?? "");
      expect(daysOf(phone)).toEqual(all);
      expect(daysOf(laptop)).toEqual(all);
    }),
    { seed: 20_270_102, numRuns: 60 },
  );
});

test("rule 14: an entry of a copy that cannot be read is left out alone", async () => {
  const phone = phoneWith(dayTold("2026-12-01"), dayTold("2026-12-02"), dayTold("2026-12-03"));
  const { html } = await makeCopy(source(phone));
  const broken = html.replace(
    '"kind":"day","day":"2026-12-02"',
    '"kind":"song","day":"2026-12-02"',
  );
  expect(broken).not.toBe(html);

  const fresh = new DiaryPhone().start();
  expect(fresh.openCopy(broken)).toEqual({ isOpen: true, days: 2 });
  expect(fresh.read().entries.map(({ day }) => day)).toEqual(["2026-12-03", "2026-12-01"]);
});

test("a file without the days is no copy, and changes nothing", () => {
  const phone = phoneWith(dayTold("2026-12-01"));
  const before = phone.kept();
  for (const file of [
    "",
    "<h1>My days</h1>",
    '<script type="application/json" id="streetthai-my-days">{"version":1}</script>',
    '<script id="streetthai-my-days">alert(1)</script>',
  ])
    expect(phone.start().openCopy(file)).toEqual({ isOpen: false, why: "no-copy" });
  expect(phone.kept()).toBe(before);
});

test("a phone without room keeps what it had, and says so", async () => {
  const { html } = await makeCopy(source(phoneWith(dayTold("2026-12-01"), dayTold("2026-12-02"))));
  const phone = phoneWith(dayTold("2027-01-01"));
  const before = phone.kept();
  for (const room of [0, 1]) {
    phone.room = room;
    const diary = phone.start();
    expect(diary.openCopy(html)).toEqual({ isOpen: false, why: "no-room" });
    expect(diary.read().entries).toHaveLength(1);
    expect(phone.kept()).toBe(before);
  }
});

test("rule 28: on a new phone the copy that was opened is the last one, and newer days are not in it", async () => {
  const old = phoneWith(dayTold("2026-12-30"));
  old.day = "2026-12-31";
  const copy = await makeCopy(source(old));
  const diary = new DiaryPhone().start();
  diary.openCopy(copy.html);
  expect(diary.read().lastCopy).toEqual({ day: "2026-12-31", at: copy.at });

  const other = phoneWith(dayTold("2026-12-01"));
  other.start().openCopy(copy.html);
  expect(other.start().read().lastCopy, "its own day is not in that file").toBeUndefined();
});

test("the file reads like the page, and nothing that somebody wrote becomes a part of it", async () => {
  const evil = '<img src=x onerror="alert(1)">';
  const phone = phoneWith(
    dayTold("2026-11-28", { question: "What did you do yesterday?" }),
    dayTold("2026-12-01", { ownWord: evil, english: `${evil}.`, line: "gone", to: evil }),
    personHeard("2026-12-29", { who: "A neighbour", english: "hungry", caught: "word" }),
    talkHeld("2027-01-02", { name: "At the market" }),
  );
  const { name, html } = await makeCopy(source(phone));
  expect(name).toBe("my-days-2027-01-02.html");
  for (const words of [
    "<h1>My days</h1>",
    "January 2027",
    "At the market",
    "“… hungry …”",
    "ไทย ive-eaten",
    "November 2026",
    "Ploy: “What did you do yesterday?”",
    "I went to the sea.",
    "is your own word, so the voice leaves a gap there.",
  ])
    expect(html).toContain(words);
  expect(html).not.toContain("<img");
  expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;.");
  expect(html.match(/<script/g)).toHaveLength(1);
  expect(
    html.replaceAll("data:audio/mpeg", "").match(/(?:https?:|src="(?!;base64)|url\()/g),
  ).toBeNull();
});

test("a real person speaks in the voice that is not the one of the Learner", async () => {
  const asked: string[] = [];
  const phone = phoneWith(dayTold("2026-12-28", { line: "word-sea" }), personHeard("2026-12-29"));
  const loadClip = async (url: string) => {
    asked.push(url);
    return clipOf(10);
  };
  await makeCopy(source(phone, { loadClip }));
  expect(asked).toEqual([
    "https://audio.test/ive-eaten-male.mp3",
    "https://audio.test/word-sea-female.mp3",
  ]);
});

test("a sound that was told on several days is in the file once, and the older days lead to it", async () => {
  const phone = phoneWith(...["2026-12-01", "2026-12-02", "2026-12-03"].map((day) => dayTold(day)));
  const { html } = await makeCopy(source(phone));
  expect(html.match(/<audio/g)).toHaveLength(1);
  expect(html.match(/Its sound stands at 3 Dec\./g)).toHaveLength(2);
});

test("a clip or a picture that cannot be loaded leaves the rest of the copy as it is", async () => {
  const phone = phoneWith(dayTold("2026-12-01"), dayTold("2026-12-02", { line: "word-sea" }));
  const { html } = await makeCopy(
    source(phone, {
      loadPicture: async () => Promise.reject(new TypeError("offline")),
      loadClip: async (url) =>
        url.includes("word-sea") ? clipOf(10) : Promise.reject(new TypeError("offline")),
    }),
  );
  expect(html.match(/<audio/g)).toHaveLength(1);
  expect(html).toContain("This sound was not on the phone when the copy was made.");
  expect(new DiaryPhone().start().openCopy(html)).toEqual({ isOpen: true, days: 2 });
});

function inDecember(date: number): string {
  return `2026-12-${String(date).padStart(2, "0")}`;
}

test("a copy that would be too large goes without its oldest sounds, and says so", async () => {
  const phone = phoneWith(
    ...Array.from({ length: 20 }, (_, place) =>
      dayTold(inDecember(place + 1), { line: `line-${place + 1}` }),
    ),
  );
  const { html } = await makeCopy(
    source(phone, { loadClip: async () => clipOf(30_000), mostBytes: 300_000 }),
  );
  const sounds = html.match(/<audio/g)?.length ?? 0;
  expect(sounds).toBeGreaterThan(4);
  expect(sounds).toBeLessThan(20);
  expect(new TextEncoder().encode(html).length).toBeLessThan(300_000);
  expect(html).toContain(
    `With every sound this file would be too large. ${20 - sounds} sentences up to ${20 - sounds} December 2026 have none.`,
  );
  const newest = html.slice(html.indexOf("<h2"), html.indexOf(`${20 - sounds} Dec<`));
  expect(newest.match(/<audio/g)).toHaveLength(sounds);
});
