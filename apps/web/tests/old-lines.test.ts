import {
  conversationTopic,
  createContentCatalog,
  helloTopic,
  libraryFrom,
  moreConversationCountries,
  moreConversationOccupations,
  parseStudioPack,
} from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import fixture from "../../../src/content/fixtures/first-conversation.json";
import { jobCatalog } from "./conversation-library.ts";
import { afterEach, expect, test } from "vitest";
import { noChoices } from "../src/features/conversation/conversation-places.ts";
import { saidIds } from "../src/features/conversation/conversation-steps.ts";
import { createMetDaysStore, metDaysKey } from "../src/features/old-lines/met-days.ts";
import { offerFrom, offerToday } from "../src/features/old-lines/offer.ts";
import { oldLines, type OldLinesQuestion } from "../src/features/old-lines/old-lines.ts";
import { createPlaceStore } from "../src/features/topics/places.ts";

const content = createContentCatalog("user-testing", committedLibrary);
/** The frozen Topics of the first conversation, with countries that are words, as in the library. */
const withCountries = createContentCatalog(
  "internal",
  libraryFrom(
    fixture.map(parseStudioPack).map((pack) => {
      const example = pack.phrases.find(({ id }) => id === "from-uk");
      if (example === undefined) return pack;
      const { status, lines } = example;
      const canada = { id: "from-canada", status, lines, meaning: "I'm from Canada." };
      const more = moreConversationCountries.map((id) => ({ id, status, lines, meaning: id }));
      return { ...pack, words: [...pack.words, canada, ...more] };
    }),
  ),
);
const free = content.phrases.filter(({ access }) => access === "free").map(({ id }) => id);
const paid = content.phrases.filter(({ access }) => access !== "free").map(({ id }) => id);
const [a = "", b = "", c = "", d = "", e = ""] = free;
const zone = process.env["TZ"];

afterEach(() => {
  if (zone === undefined) delete process.env["TZ"];
  else process.env["TZ"] = zone;
});

test("nothing comes back on the first day, and everything of it does on the next", () => {
  const phone = device();
  phone.meet(a, b, c, d);
  expect(phone.ask()).toEqual({ due: [], heardToday: 0, daysAway: undefined });
  phone.sleepOver();
  expect(phone.due()).toEqual([a, b, c, d]);
  expect(phone.ask().due[0]).toMatchObject({
    lastMet: "yesterday",
    met: { days: 1, last: "2026-01-05" },
  });
  expect(phone.ask().daysAway).toBe(1);
});

test("the lines met on the fewest days come first, then those met the longest ago", () => {
  const phone = device();
  phone.meet(a, b, c);
  phone.sleepOver();
  phone.meet(d, a);
  phone.sleepOver();
  phone.meet(e);
  phone.sleepOver();
  expect(phone.due()).toEqual([b, c, d, e, a]);
  expect(phone.ask().due.map(({ lastMet }) => lastMet)).toEqual([
    "earlier",
    "earlier",
    "earlier",
    "yesterday",
    "earlier",
  ]);
});

test("the order stays the same all day, and a line that was heard again waits for tomorrow", () => {
  const phone = device();
  phone.meet(a, b, c, d);
  phone.sleepOver();
  phone.metDays.repeat(a);
  phone.metDays.repeat(a);
  phone.metDays.repeat(b);
  phone.meet(e);
  phone.restart();
  expect(phone.due()).toEqual([c, d]);
  expect(phone.ask().heardToday).toBe(2);
  expect(phone.ask().daysAway).toBe(1);
  phone.sleepOver();
  expect(phone.due()).toEqual([c, d, e, a, b]);
  expect(phone.ask().heardToday).toBe(0);
});

test("a new day begins at midnight where the Learner is", () => {
  process.env["TZ"] = "Asia/Bangkok";
  const phone = device(new Date("2026-12-31T16:59:00Z"));
  phone.meet(a);
  phone.at("2026-12-31T16:59:59Z");
  expect(phone.due()).toEqual([]);
  phone.at("2026-12-31T17:00:00Z");
  expect(phone.metDays.today()).toBe("2027-01-01");
  expect(phone.ask().due.map(({ id, lastMet }) => [id, lastMet])).toEqual([[a, "yesterday"]]);
});

test("the night that the clocks change is one day long", () => {
  process.env["TZ"] = "Europe/Warsaw";
  const phone = device(new Date("2026-10-24T12:00:00Z"));
  phone.meet(a);
  phone.at("2026-10-25T22:30:00Z");
  expect(phone.metDays.yesterday()).toBe("2026-10-24");
  expect(phone.ask().daysAway).toBe(1);
});

test("a flight to the west does not count a line twice, and brings nothing back before the next day", () => {
  process.env["TZ"] = "Asia/Bangkok";
  const phone = device(new Date("2026-12-25T18:00:00Z"));
  phone.meet(a);
  expect(phone.metDays.today()).toBe("2026-12-26");
  process.env["TZ"] = "America/Los_Angeles";
  phone.at("2026-12-26T01:00:00Z");
  expect(phone.metDays.today()).toBe("2026-12-25");
  phone.metDays.repeat(a);
  expect(phone.metDays.read().get(a)?.days).toBe(1);
  expect(phone.due()).toEqual([]);
  phone.at("2026-12-27T20:00:00Z");
  expect(phone.due()).toEqual([a]);
});

test("a day from a clock that was years ahead does not hold a line back once it is met again", () => {
  const phone = device(new Date(2036, 0, 5, 9));
  phone.meet(a);
  phone.at(new Date(2026, 0, 5, 9));
  phone.metDays.repeat(a);
  phone.sleepOver();
  expect(phone.due()).toEqual([a]);
  expect(phone.ask().daysAway).toBe(1);
});

test("after a week away everything comes back, and the screen learns how long it was, all day", () => {
  const phone = device();
  phone.meet(a, b);
  phone.sleepOver(8);
  expect(phone.due()).toEqual([a, b]);
  expect(phone.ask().daysAway).toBe(8);
  phone.metDays.repeat(a);
  phone.metDays.repeat(b);
  expect(phone.ask()).toEqual({ due: [], heardToday: 2, daysAway: 8 });
});

test("a Learner who has met every free phrase gets all of them, and a paid one only with the Pass", () => {
  const phone = device();
  phone.meet(...free, ...paid.slice(0, 2));
  phone.sleepOver();
  expect(phone.due()).toEqual(free);
  expect(phone.due({ hasPaidAccess: true })).toHaveLength(free.length + 2);
  expect(phone.due({ except: [a, c] })).toEqual(free.filter((id) => id !== a && id !== c));
});

test("a Learner who has only done the talk gets the own lines back, the country as a word", () => {
  const phone = device();
  const said = saidIds({
    ...noChoices,
    name: "Kim",
    country: "from-canada",
    occupation: "on-holiday",
  });
  for (const id of said) phone.metDays.meet(id);
  expect(phone.due()).toEqual([]);
  phone.sleepOver();
  expect(phone.due()).toEqual([
    "hello",
    "my-name-sam",
    "whats-your-name",
    "from-canada",
    "on-holiday",
    "nice-to-meet-you",
  ]);
  const country = phone.ask().due.find(({ kind }) => kind === "word");
  expect(country).toEqual({
    kind: "word",
    id: "from-canada",
    topicId: "greetings",
    isConversation: true,
    lastMet: "yesterday",
    met: { days: 1, last: "2026-01-05" },
  });
});

test("one that came back and has rested opens the day, and those that never came back get the other places", () => {
  const phone = device();
  const [one, two, three] = [free.slice(0, 5), free.slice(5, 10), free.slice(10, 15)];
  phone.meet(...one);
  phone.sleepOver();
  expect(phone.offered()).toEqual(one);
  phone.hear(...one);
  phone.meet(...two);
  phone.sleepOver();
  expect(phone.offered(), "one night is no rest for those that came back").toEqual(two);
  phone.hear(...two);
  phone.meet(...three);
  phone.sleepOver();
  expect(phone.offered()).toEqual([one[0], ...three, ...one.slice(1)]);
});

test("lines of a conversation come before the others, also those from yesterday", () => {
  const phone = device();
  phone.meet("how-much", "check-bill", "no-thank-you", "yes-please", "sorry", "bottle-of-water");
  phone.sleepOver();
  phone.meet("hows-it-going", "im-good", "whats-your-name");
  phone.sleepOver();
  expect(phone.offered()).toEqual([
    "hows-it-going",
    "im-good",
    "whats-your-name",
    "how-much",
    "check-bill",
    "no-thank-you",
    "yes-please",
    "sorry",
    "bottle-of-water",
  ]);
});

test("a line that has waited three days for its first return goes before those of a conversation", () => {
  const phone = device();
  const waiting = ["how-much", "check-bill"];
  phone.meet(...waiting);
  phone.sleepOver(2);
  phone.meet("hows-it-going", "im-good");
  phone.sleepOver();
  expect(phone.offered()).toEqual([...waiting, "hows-it-going", "im-good"]);
});

test("among those that have rested, the longest rested goes first, also before those of a conversation", () => {
  const phone = device();
  const [talked, others] = [
    ["hows-it-going", "im-good"],
    ["how-much", "check-bill"],
  ];
  for (const ids of [others, talked]) {
    phone.meet(...ids);
    phone.sleepOver();
    phone.hear(...ids);
  }
  phone.sleepOver(3);
  expect(phone.offered()).toEqual([...others, ...talked]);
});

test("a line rests two days after its first return, then four, eight and sixteen, and never longer", () => {
  const phone = device();
  phone.meet(a);
  phone.sleepOver();
  const rests: number[] = [];
  for (let turn = 0; turn < 7; turn += 1) {
    phone.hear(a);
    let days = 0;
    do {
      phone.sleepOver();
      days += 1;
    } while (phone.offered().length === 0);
    rests.push(days);
  }
  expect(rests).toEqual([2, 4, 8, 16, 16, 16, 16]);
});

const talks: readonly [string, readonly string[]][] = [
  ["with the talk from memory", saidIds({ ...noChoices, occupation: "on-holiday" })],
  ["without it", []],
];

test.each(
  talks.flatMap(([name, said]) =>
    [[], [3], [3, 4], [2, 5, 6, 9]].map((skipped) => ({ name, said, skipped })),
  ),
)(
  "$name, one Scene a day, every phrase comes back on the next day that the Learner is here, without days $skipped",
  ({ said, skipped }) => {
    const days = daysTo(14).filter((day) => !skipped.includes(day));
    const { met, back } = walk({ days, said });
    const first = [...met.keys()].map((id) => [id, back.get(id)?.[0]]);
    expect(first).toEqual([...met].map(([id, day]) => [id, days.find((one) => one > day)]));
  },
);

test.each([
  { forgets: "nothing", every: 0, twice: 0.75 },
  { forgets: "every second one", every: 2, twice: 0.65 },
])(
  "with the Pass, who learns all of it and forgets $forgets has everything back, most of it twice, and what was forgotten soon",
  ({ every, twice }) => {
    const days = daysTo(90);
    const { met, back, waits } = walk({ days, scenes: allScenes, every });
    const learned = [...met].filter(([, day]) => day < 90).map(([id]) => id);
    expect(learned.length).toBeGreaterThan(400);
    expect(learned.filter((id) => !back.has(id))).toEqual([]);
    const often = learned.filter((id) => (back.get(id)?.length ?? 0) > 1);
    expect(often.length / learned.length).toBeGreaterThan(twice);
    expect(Math.max(0, ...waits)).toBeLessThanOrEqual(4);
  },
);

test("without the Pass, who has learned every free phrase gets few of them on a day, and none too often", () => {
  const { back, sizes } = walk({ days: daysTo(90) });
  const late = sizes.slice(45);
  expect(late.reduce((sum, size) => sum + size, 0) / late.length).toBeLessThan(8);
  const rests = [...back.values()].map((days) =>
    days.slice(1).map((day, at) => day - (days[at] ?? day)),
  );
  expect(rests.filter(([first = 0]) => first < 2)).toEqual([]);
  expect(rests.filter((all) => all.slice(1).some((rest) => rest < 4))).toEqual([]);
});

test("somebody who has learned less gets less, and none comes twice on a day", () => {
  const phone = device();
  expect(phone.offered()).toEqual([]);
  phone.sleepOver();
  phone.meet(a, b);
  phone.sleepOver();
  expect(phone.offered()).toEqual([a, b]);
  phone.hear(a, b);
  phone.sleepOver();
  expect(phone.offered()).toEqual([]);
});

test("they stay the same all day, also when one of them was heard and the app opens again", () => {
  const phone = device();
  phone.meet(...free.slice(0, 20));
  phone.sleepOver();
  const lines = phone.offered();
  expect(lines).toHaveLength(18);
  phone.hear(b);
  phone.restart();
  expect(phone.offered()).toEqual(lines);
});

test("a day that began with the six of an older version keeps them, and the next day has more", () => {
  const phone = device();
  phone.meet(...free.slice(0, 20));
  phone.sleepOver();
  const six = free.slice(0, 6);
  phone.metDays.keepOffer({ day: phone.metDays.today(), lines: six, passed: [a] });
  phone.restart();
  expect(phone.offered()).toEqual(six);
  phone.hear(...six);
  phone.sleepOver();
  expect(phone.offered()).toEqual(free.slice(6, 20));
});

test("who stops early loses nothing: what was left comes back the next day", () => {
  const phone = device();
  phone.meet(...free.slice(0, 18));
  phone.sleepOver();
  const lines = phone.offered();
  phone.hear(...lines.slice(0, 4));
  phone.metDays.keepOffer({ day: phone.metDays.today(), lines, passed: lines });
  phone.sleepOver();
  expect(phone.offered()).toEqual(expect.arrayContaining(lines.slice(4)));
});

test("two that the Learner did not remember open the next day and the others open its second part, until they are heard again", () => {
  const phone = device();
  phone.meet(a, b, c, d, e);
  phone.sleepOver();
  phone.hear(a, b, c, d, e);
  for (const id of [c, d, e]) phone.metDays.miss(id, true);
  phone.metDays.miss(d, false);
  phone.metDays.miss(a, true);
  phone.meet(...free.slice(5, 10));
  phone.restart();
  phone.sleepOver();
  expect(phone.offered()).toEqual([a, c, free[5], free[6], e, ...free.slice(7, 10)]);
  phone.hear(a);
  expect([...phone.metDays.missed()]).toEqual([c, e]);
});

test("somebody who forgets every second one sees each of them again the next day", () => {
  const phone = device();
  let count = 0;
  let forgotten: string[] = [];
  for (let day = 0; day < 12; day += 1) {
    const old = phone.offered();
    expect(old).toEqual(expect.arrayContaining(forgotten));
    phone.hear(...old);
    forgotten = old.filter(() => (count += 1) % 2 === 0);
    for (const id of forgotten) phone.metDays.miss(id, true);
    phone.meet(...free.slice(day * 5, day * 5 + 5));
    phone.sleepOver();
  }
  expect(count).toBeGreaterThan(50);
});

test("after a week away the old ones are there, and no more than on any other day", () => {
  const phone = device();
  phone.meet(...free.slice(0, 5));
  phone.sleepOver();
  phone.hear(...free.slice(0, 5));
  phone.meet(...free.slice(5, 10));
  phone.sleepOver(8);
  expect(phone.offered()).toEqual([free[0], ...free.slice(5, 10), ...free.slice(1, 5)]);
});

test.each(moreConversationCountries)(
  '"%s" from "Another country" comes back as its own line',
  async (country) => {
    const phone = device();
    for (const id of saidIds({ ...noChoices, country })) phone.metDays.meet(id);
    phone.sleepOver();
    const [word] = phone.ask({ content: withCountries }).due.filter(({ kind }) => kind === "word");
    expect(word).toMatchObject({ id: country, topicId: helloTopic });
    const topic = await withCountries.loadTopic(helloTopic);
    expect(topic?.words.map(({ id }) => id)).toContain(country);
  },
);

test.each(moreConversationOccupations)('"%s" from "Another job" comes back', (occupation) => {
  const phone = device();
  for (const id of saidIds({ ...noChoices, occupation })) phone.metDays.meet(id);
  phone.sleepOver();
  const { due } = phone.ask({ content: jobCatalog });
  expect(due.find(({ id }) => id === occupation)).toMatchObject({
    kind: "word",
    topicId: conversationTopic,
  });
});

test("a country that the Learner wrote does not come back, and no other country does in its place", () => {
  const phone = device();
  const said = saidIds({ ...noChoices, country: "another", ownCountry: "Brazil" });
  for (const id of said) phone.metDays.meet(id);
  phone.sleepOver();
  expect(phone.due()).toEqual(["hello", "my-name-sam", "whats-your-name", "nice-to-meet-you"]);
});

test("a word that comes back is among the words of the Topic that it names", async () => {
  const phone = device();
  phone.metDays.meet("from-canada");
  phone.sleepOver();
  const [word] = phone.ask({ content: withCountries }).due;
  if (word?.kind !== "word") throw new Error("the country does not come back");
  const topic = await withCountries.loadTopic(word.topicId);
  expect(topic?.words.find(({ id }) => id === word.id)?.meaning).toBe("I'm from Canada.");
});

test("a line that the Learner did not say in the talk is not one of the own lines", () => {
  expect(saidIds(noChoices)).toEqual([
    "hello",
    "my-name-sam",
    "whats-your-name",
    "nice-to-meet-you",
  ]);
  expect(saidIds({ ...noChoices, country: "another", occupation: "none" })).toEqual(
    saidIds(noChoices),
  );
});

test("a phrase met before the device kept days comes back, on a day that nobody knows", () => {
  const phone = device();
  createPlaceStore(() => phone.storage).meet({ id: a });
  phone.restart();
  expect(phone.ask().due).toMatchObject([{ id: a, lastMet: "unknown" }]);
  phone.meet(a);
  expect(phone.metDays.read().get(a)?.days).toBe(2);
  expect(phone.ask()).toEqual({ due: [], heardToday: 1, daysAway: undefined });
});

test("another tab loses nothing", () => {
  const phone = device();
  phone.meet(a);
  const other = createMetDaysStore(() => phone.storage, { now: phone.now });
  other.meet(b);
  phone.meet(c);
  phone.sleepOver();
  phone.restart();
  expect(phone.due({ places: { opened: [], recent: [] } })).toEqual([a, b, c]);
});

test("a tab that was open since yesterday takes over what another one has offered and left behind today", () => {
  const phone = device();
  phone.meet(a, b, c);
  const other = createMetDaysStore(() => phone.storage, { now: phone.now });
  expect(other.read().size).toBe(3);
  phone.sleepOver();
  const offer = { day: phone.metDays.today(), lines: [a, b, c], until: c };
  phone.metDays.keepOffer({ ...offer, passed: [a] });
  phone.metDays.repeat(a);

  expect(offerToday(other)).toEqual({ ...offer, passed: [a] });
  expect(other.read().get(a)?.days).toBe(2);
  other.keepOffer({ day: other.today(), lines: [b, c], until: b, passed: [b] });
  for (const store of [other, phone.metDays]) {
    expect(store.offer()).toEqual({ ...offer, passed: [a, b] });
  }
});

test.each(["", "[]", "{", '{"last":"soon","lines":[]}', '{"last":"2026-01-05","lines":[["x",1]]}'])(
  "a broken record counts as none: %s",
  (text) => {
    const phone = device();
    phone.storage.setItem(metDaysKey, text);
    phone.restart();
    expect(phone.ask()).toEqual({ due: [], heardToday: 0, daysAway: undefined });
    phone.meet(a);
    expect(phone.metDays.read().get(a)?.days).toBe(1);
  },
);

test("a blocked or full storage keeps the days until the app reloads", () => {
  let now = new Date(2026, 0, 5, 9);
  const blocked = createMetDaysStore(
    () => {
      throw new Error("blocked");
    },
    { now: () => now },
  );
  blocked.meet(a);
  blocked.meet(b);
  now = new Date(2026, 0, 6, 9);
  const places = { opened: [a, b], recent: [a, b] };
  expect(
    oldLines({ content, metDays: blocked, places, hasPaidAccess: false }).due.map(({ id }) => id),
  ).toEqual([a, b]);
});

function device(start = new Date(2026, 0, 5, 9)) {
  const kept = new Map<string, string>();
  const storage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
  };
  let time = start;
  const now = () => time;
  const open = () => {
    const metDays = createMetDaysStore(() => storage, { now });
    return { metDays, places: createPlaceStore(() => storage, metDays) };
  };
  let app = open();
  const ask = (asked: Partial<OldLinesQuestion> = {}) =>
    oldLines({
      content,
      metDays: app.metDays,
      places: app.places.read(),
      hasPaidAccess: false,
      ...asked,
    });
  return {
    storage,
    now,
    ask,
    due: (asked?: Partial<OldLinesQuestion>) => ask(asked).due.map(({ id }) => id),
    /** What Home brings back, as it notes it. */
    offered(asked?: Partial<OldLinesQuestion>) {
      const { metDays } = app;
      const offer =
        offerToday(metDays) ?? offerFrom(ask(asked).due, metDays.missed(), metDays.today());
      app.metDays.keepOffer(offer);
      return offer.lines;
    },
    hear(...ids: readonly string[]) {
      for (const id of ids) app.metDays.repeat(id);
    },
    get metDays() {
      return app.metDays;
    },
    meet(...ids: readonly string[]) {
      for (const id of ids) app.places.meet({ id });
    },
    restart() {
      app = open();
    },
    at(next: string | Date) {
      time = new Date(next);
    },
    sleepOver(days = 1) {
      time = new Date(time.getFullYear(), time.getMonth(), time.getDate() + days, 9);
    },
  };
}

test("a damaged note of what came back loses only itself, and not the days", () => {
  const phone = device();
  phone.meet(a, b);
  phone.sleepOver();
  const { offer: _none, ...kept } = JSON.parse(phone.storage.getItem(metDaysKey) ?? "{}");
  phone.storage.setItem(metDaysKey, JSON.stringify({ ...kept, offer: { day: "soon", lines: 7 } }));
  phone.restart();
  expect(phone.metDays.offer()).toBeUndefined();
  expect(phone.due()).toEqual([a, b]);
});

test("the note of an older version, which knew no passed ones, still counts", () => {
  const phone = device();
  phone.meet(a, b);
  const kept = JSON.parse(phone.storage.getItem(metDaysKey) ?? "{}");
  const offer = { day: "2026-01-05", lines: [a], again: [] };
  phone.storage.setItem(metDaysKey, JSON.stringify({ ...kept, offer, missed: 7 }));
  phone.restart();
  expect(phone.metDays.offer()).toEqual({ day: "2026-01-05", lines: [a], passed: [] });
  expect(phone.metDays.missed().size).toBe(0);
});

function daysTo(last: number): readonly number[] {
  return Array.from({ length: last }, (_, index) => index + 1);
}

interface Course {
  /** The days on which the Learner is here. */
  readonly days: readonly number[];
  /** What the Learner said in the talk on the first of them. */
  readonly said?: readonly string[];
  readonly scenes?: readonly (readonly string[])[];
  /** Which of the old phrases the Learner does not remember, such as every second. None with 0. */
  readonly every?: number;
}

/** A Learner who hears all that comes back and then does one Scene on each day, as long as there are any. */
function walk({ days, said = [], scenes = freeScenes, every = 0 }: Course) {
  const phone = device();
  const met = new Map(said.map((id) => [id, days[0] ?? 1]));
  const back = new Map<string, number[]>();
  const forgotten = new Map<string, number>();
  const waits: number[] = [];
  const sizes: number[] = [];
  let count = 0;
  for (const id of said) phone.metDays.meet(id);
  for (const [turn, day] of days.entries()) {
    const old = phone.offered({ hasPaidAccess: scenes === allScenes });
    expect(old.length).toBeLessThanOrEqual(18);
    expect(new Set(old).size).toBe(old.length);
    sizes.push(old.length);
    phone.hear(...old);
    for (const id of old) {
      back.set(id, [...(back.get(id) ?? []), day]);
      waits.push(day - (forgotten.get(id) ?? day));
      forgotten.delete(id);
      count += 1;
      if (every === 0 || count % every > 0) continue;
      phone.metDays.miss(id, true);
      forgotten.set(id, day);
    }
    const scene = scenes[turn] ?? [];
    phone.meet(...scene);
    for (const id of scene) if (!met.has(id)) met.set(id, day);
    phone.sleepOver((days[turn + 1] ?? day + 1) - day);
  }
  for (const [id, day] of met) if (day === days.at(-1) && !back.has(id)) met.delete(id);
  return { met, back, waits, sizes };
}

const freeScenes = content.topics
  .filter(({ access }) => access === "free")
  .flatMap(({ scenes }) => scenes.map(({ phrases }) => phrases.map(({ id }) => id)));
const allScenes = content.topics.flatMap(({ scenes }) =>
  scenes.map(({ phrases }) => phrases.map(({ id }) => id)),
);
