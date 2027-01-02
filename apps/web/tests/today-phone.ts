import {
  afterFirstVisit,
  afterMove,
  linesIn,
  momentNow,
  startEvening,
  startOneMore,
  type Minutes,
  type Moment,
  type TalkRecord,
} from "@streetthai/talk";
import { street } from "@streetthai/talk/street";
import { bananaInDays } from "../src/features/first-visit/banana-in-days.ts";
import {
  newLinesOf,
  startVisit,
  taughtLines,
  type FirstVisit,
} from "../src/features/first-visit/visit-run.ts";
import { createMetDaysStore } from "../src/features/old-lines/met-days.ts";
import { changeTalk } from "../src/features/talk-page/change-talk.ts";
import { talkWorld } from "../src/features/talk-page/talk-world.ts";
import type { TodayName } from "../src/features/today/today-state.ts";
import { politeWordKey } from "../src/db/learner-voice-store.ts";
import { mountApp, type AppSetup, type MountedApp } from "./app-harness.tsx";
import { wholeLibrary } from "./places-device.ts";
import { linesOfFirstWeeks } from "./talk-page-harness.tsx";
import { daysBefore, movesIn, TalkPhone } from "./talk-phone.ts";

/** The app loads both pages late, and what they say and keep. A test doesn't wait for that. */
await Promise.all([
  import("../src/features/talk-page/talk-open.tsx"),
  import("../src/features/today/today-open.tsx"),
  import("../src/features/talk-page/daily-talk.ts"),
  wholeLibrary.loadTalkLines(linesOfFirstWeeks),
  wholeLibrary.loadLists(),
]);

export interface Before {
  /** The Evening that comes next. */
  readonly evening: number;
  readonly daysAway?: number;
  readonly knows?: readonly string[];
  /** Big Talks before this Evening were not held. */
  readonly holdsNone?: boolean;
}

/** A phone on which somebody has finished every Evening before this one. */
export function phoneBefore({
  evening,
  daysAway = 1,
  knows,
  holdsNone = false,
}: Before): TalkPhone {
  const phone = new TalkPhone();
  phone.finished(evening - 1);
  phone.knows(knows ?? linesOfFirstWeeks);
  if (!holdsNone) phone.held(evening);
  if (evening > 1) phone.hadTalk(daysBefore(phone.day, daysAway), evening - 1);
  return phone;
}

export interface Talking {
  readonly minutes?: Minutes;
  readonly isOneMore?: boolean;
  /** Leaves the talk on this screen. Left out, it goes on to its end. */
  readonly leavesAt?: (moment: Moment) => boolean;
}

/** Talks on this phone as somebody does who says every line. */
export async function talks(phone: TalkPhone, talking: Talking = {}): Promise<void> {
  const { minutes = 3, isOneMore = false, leavesAt = () => false } = talking;
  const dailyTalk = phone.open();
  const learner = phone.learner(dailyTalk);
  const texts = await phone.textsOf(dailyTalk, learner);
  const change = (next: (record: TalkRecord) => TalkRecord) =>
    changeTalk({ dailyTalk, texts, learner }, next);
  change((record) => {
    const world = talkWorld(texts, learner, undefined);
    const options = { record, world, minutes, random: () => 0.5 };
    return isOneMore ? startOneMore(options) : startEvening(options);
  });
  for (;;) {
    const moment = momentNow(dailyTalk.store.read());
    if (moment === undefined || moment.kind === "done" || leavesAt(moment)) return;
    const [move] = movesIn(moment);
    if (move === undefined) return;
    change((record) => afterMove(record, move, phone.day));
  }
}

/** A phone in each state of *Today*. */
export const phones: Readonly<Record<TodayName, () => Promise<TalkPhone>>> = {
  new: async () => new TalkPhone(),
  "from-old-app": async () => fromOldApp(["hello", "and-you"]),
  "first-visit-left": async () => {
    const phone = new TalkPhone();
    phone.open().firstVisit.save({
      ...startVisit("spicy", phone.day),
      step: "falls-or-rises",
      linesReady: ["hello", "there-yet#1"],
    });
    return phone;
  },
  "first-visit-done": () => heldFirstVisit(),
  before: async () => phoneBefore({ evening: 4 }),
  "big-talk-soon": async () =>
    phoneBefore({ evening: 7, knows: linesOfFirstWeeks.filter((line) => line !== "delicious") }),
  "big-talk-ready": async () => phoneBefore({ evening: 10, holdsNone: true }),
  left: async () => {
    const phone = phoneBefore({ evening: 4 });
    await talks(phone, { leavesAt: ({ kind }) => kind === "your-day" });
    return phone;
  },
  done: () => after(4),
  "done-whole-talk": () => after(8),
  "done-errand": () => after(7),
  "long-away": async () => phoneBefore({ evening: 8, daysAway: 30 }),
  "no-signal": async () => {
    const phone = await withClips(phoneBefore({ evening: 4 }));
    phone.hasSignal = false;
    return phone;
  },
  "story-missing": async () => {
    const phone = phoneBefore({ evening: 4 });
    phone.hasSignal = false;
    return phone;
  },
  "all-told": async () => phoneBefore({ evening: street.evenings.length + 1 }),
};

/** Somebody who learned these phrases before there were talks. */
export function fromOldApp(phrases: readonly string[]): TalkPhone {
  const phone = new TalkPhone();
  const now = () => new Date(`${daysBefore(phone.day, 1)}T19:00:00`);
  const metDays = createMetDaysStore(phone.openStorage, { now });
  for (const id of phrases) metDays.meet(id);
  return phone;
}

/** Somebody has just gone inside after their first visit. */
export async function heldFirstVisit(
  visit: Partial<FirstVisit> = {},
  phone = new TalkPhone(),
): Promise<TalkPhone> {
  const dailyTalk = phone.open();
  const learner = phone.learner(dailyTalk);
  const texts = await phone.textsOf(dailyTalk, learner);
  const before: FirstVisit = {
    ...startVisit("spicy", phone.day),
    said: taughtLines,
    ...visit,
    step: "go-inside",
  };
  const learned = newLinesOf(before);
  changeTalk({ dailyTalk, texts, learner }, (record) =>
    afterFirstVisit(record, {
      world: talkWorld(texts, learner, undefined),
      who: "ploy",
      learned,
      met: learned,
    }),
  );
  dailyTalk.diary.tell(bananaInDays(phone.day));
  dailyTalk.firstVisit.save({ ...before, step: "done" });
  return phone;
}

export function openToday(
  phone: TalkPhone,
  path = "/new",
  setup: AppSetup = {},
): Promise<MountedApp> {
  const { clips, signal } = phone.open();
  phone.local.set(politeWordKey, "ka");
  return mountApp(path, {
    content: wholeLibrary,
    local: phone.local,
    now: new Date(`${phone.day}T19:00:00`),
    talkPhone: { clips, signal },
    ...setup,
  });
}

async function after(evening: number): Promise<TalkPhone> {
  const phone = phoneBefore({ evening });
  await talks(phone);
  return phone;
}

/** Every recording of the library is on the phone. */
async function withClips(phone: TalkPhone): Promise<TalkPhone> {
  const { lines } = await phone.textsOf(phone.open());
  const all = (["female", "male"] as const).flatMap((voice) =>
    linesOfStreet.flatMap((id) => lines.find(id, voice)?.spoken.clip?.url ?? []),
  );
  phone.onPhone = new Set(all);
  return phone;
}

const linesOfStreet = linesIn(street).map(({ line }) => line);
