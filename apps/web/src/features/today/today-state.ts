import type {
  Clip,
  LeftTalk,
  Minutes,
  Moment,
  OpenToday,
  Place,
  TalkToday,
  ToldVoice,
} from "@streetthai/talk";
import { anotherTalk } from "./another-talk.ts";
import type { DiaryDay, DiaryEntry, TalkHeld } from "../days/diary-entry.ts";
import type { LocalDay } from "../old-lines/met-days.ts";
import type { HowToBegin } from "../talk-page/use-talk.ts";
import { gainOf, type Gain, type LinesOfToday } from "./gain.ts";
import { tortoiseVisit } from "./tortoise-visits.ts";
import { firstShown, type FirstDone, type FirstNow } from "./first-today.ts";

/** All that decides what *Today* shows. */
export interface TodayNow {
  readonly today: TalkToday;
  /** The screen of the last talk. */
  readonly moment: Moment | undefined;
  /** The Evening that comes next. */
  readonly nextEvening: number;
  /** The length that the Learner chose last. */
  readonly length: Minutes;
  /** `story-missing`: there is no signal, and a recording of the next Evening isn't on the phone. */
  readonly signal: "there" | "none-needed" | "story-missing";
  /** The day that it is for the Learner. It begins at 4 in the morning. */
  readonly day: LocalDay;
  /** The diary, the newest entry first. */
  readonly entries: readonly DiaryEntry[];
  readonly meaningOf: (clip: Clip) => string | undefined;
  /** The voice of the Learner's own lines. */
  readonly voice: Clip["voice"];
  /** What the talks asked for today, and what of it was said aloud. */
  readonly lines?: Omit<LinesOfToday, "errand"> | undefined;
  /** The first visit, and what somebody brought from before it. */
  readonly first?: FirstNow | undefined;
}

export type TodayName =
  | "new"
  | "from-old-app"
  | "first-visit-left"
  | "first-visit-done"
  | "before"
  | "big-talk-soon"
  | "big-talk-ready"
  | "left"
  | "done"
  | "done-whole-talk"
  | "done-errand"
  | "long-away"
  | "no-signal"
  | "story-missing"
  | "all-told";

/** *Today* as it shows now: one picture, one question, and one button. */
export interface TodayShown {
  readonly is: TodayName;
  /** The gecko's wall in the place of what is open. */
  readonly onWall: boolean;
  /** What the gecko says. */
  readonly gecko?: string;
  /** What stands on the picture. */
  readonly pill?: string;
  readonly lead?: string;
  /** What was said there, in ink. */
  readonly said?: string;
  readonly question: string;
  readonly note?: string;
  readonly large: TodayButton;
  /** The Learner chooses how long it takes. The length of the large button is the one that is chosen already. */
  readonly asksLength?: true;
  /** Under the large button. */
  readonly between?: string;
  readonly small: readonly TodayButton[];
  /** What they take with them from today. It stands over the question. */
  readonly gain?: Gain;
  /** What stays open after a whole talk, which has the headline. */
  readonly next?: Pick<OpenToday, "question" | "recap">;
  /** What the Learner told today. It is in *My days* now. */
  readonly told?: DiaryDay;
  /** The whole talk that they held today. */
  readonly held?: DiaryEntry & TalkHeld;
  /** What the first visit left behind. */
  readonly firstDone?: FirstDone;
  /** What the tortoise does on the floor. `note` tells it. */
  readonly tortoise?: "sets-off" | "is-back";
  /** It tells where everything from before is now. */
  readonly saysWhere?: true;
}

export interface TodayButton {
  readonly words: string;
  readonly minutes: Minutes;
  readonly how: HowToBegin;
  /** It leads to the first visit and not to a talk. */
  readonly goesTo?: "first visit";
  /** It goes on where the Learner left. */
  readonly goesOn?: true;
}

/** Says which state *Today* is in, and every word of it. */
export function todayShown(now: TodayNow): TodayShown {
  const { today } = now;
  const left = today.left ?? today.oneMoreLeft;
  if (left !== undefined) return leftInTheMiddle(now, left);
  const told = now.entries.filter(({ day }) => day === now.day);
  const first = firstShown(now);
  if (first !== undefined) return first;
  const held = told.find((entry): entry is DiaryEntry & TalkHeld => entry.kind === "talk");
  if (held !== undefined) return afterWholeTalk(now, held);
  if (today.state === "done") {
    return afterTalk(
      now,
      told.find((entry): entry is DiaryDay => entry.kind === "day"),
    );
  }
  return beforeTalk(now);
}

function beforeTalk(now: TodayNow): TodayShown {
  const { today, nextEvening, signal, length } = now;
  const { open, bigTalk, away } = today;
  const pill = signal === "there" ? undefined : "No signal";
  const ready = { onWall: false, ...starting(length) } as const;
  if (today.isAllTold) {
    return {
      ...ready,
      is: "all-told",
      onWall: true,
      ...(pill !== undefined && { pill }),
      lead: "That is the story so far, and the whole street knows you now.",
      question: "They still want to hear about your day.",
    };
  }
  if (signal === "story-missing") {
    return {
      ...ready,
      is: "story-missing",
      onWall: true,
      pill: "No signal",
      lead: "The story waits for the next signal. You can still talk with your street:",
      question: "Somebody wants to hear about your day.",
    };
  }
  const noSignal = signal === "none-needed" && { pill: "No signal, and none needed" };
  if (away === "three-weeks") {
    return {
      ...starting(1),
      ...noSignal,
      is: "long-away",
      onWall: true,
      gecko: "You were away? I thought you were in the kitchen.",
      ...(open !== undefined && { lead: `So far: ${open.recap}` }),
      question: open?.question ?? firstQuestion,
    };
  }
  if (bigTalk?.comes === "waiting") {
    return {
      ...noSignal,
      is: "big-talk-ready",
      onWall: false,
      lead: "You have every line for this talk now.",
      question: `${bigTalk.title}.`,
      note: "From memory, in about 6 minutes. Help is there if you get stuck.",
      large: { words: startTalk, minutes: 6, how: "one more" },
      small: [{ words: "Go on with the story instead", minutes: length, how: "evening" }],
    };
  }
  const visit = bigTalk?.soon === undefined ? tortoiseVisit(nextEvening) : undefined;
  const note =
    bigTalk?.soon !== undefined
      ? `${bigTalk.missing.length === 1 ? "One more new line" : "Two more new lines"}, and ${bigTalk.soon}, all from memory.`
      : visit !== undefined
        ? visit.isBack
        : nextEvening >= 2 && nextEvening <= 5
          ? "You will hear it. Then somebody asks about your day, and you answer in Thai."
          : undefined;
  const said = open?.said && now.meaningOf({ line: open.said, voice: now.voice });
  return {
    ...ready,
    ...noSignal,
    is:
      bigTalk?.soon !== undefined
        ? "big-talk-soon"
        : bigTalk?.comes === "tonight"
          ? "big-talk-ready"
          : signal === "there"
            ? "before"
            : "no-signal",
    ...(open !== undefined && { lead: said ? open.last : open.last.replace(/:$/, ".") }),
    ...(said && { said }),
    question: open?.question ?? firstQuestion,
    ...(note !== undefined && { note }),
    ...(visit !== undefined && { tortoise: "is-back" }),
  };
}

function leftInTheMiddle(now: TodayNow, left: LeftTalk): TodayShown {
  const { today, moment, length } = now;
  const isEvening = today.left !== undefined;
  const voice = moment?.told.findLast((one): one is ToldVoice => one.is === "voice");
  const english = voice?.showsMeaning ? (voice.means ?? now.meaningOf(voice.clip)) : undefined;
  const at = moment === undefined ? "" : `You were ${placeNames[moment.place]}.`;
  const verb = english?.endsWith("?") ? "asked you" : "said";
  const asks = moment !== undefined && "asks" in moment ? moment.asks : undefined;
  return {
    is: "left",
    onWall: false,
    lead:
      voice === undefined || english === undefined ? at : `${at} ${voice.who.name} ${verb}:`.trim(),
    ...(english !== undefined && { said: `“${english}”` }),
    question: asks?.endsWith("?") ? asks : "The street waits for you.",
    large: {
      words: `Go on, ${left.minutes === 1 ? "1 minute" : `${left.minutes} minutes`} left`,
      minutes: length,
      how: isEvening ? "evening" : "one more",
      goesOn: true,
    },
    small: isEvening ? [{ words: "Begin again", minutes: length, how: "anew" }] : [],
  };
}

function afterTalk(now: TodayNow, told: DiaryDay | undefined): TodayShown {
  const { today, moment } = now;
  const { open, errand } = today;
  const gecko = moment?.kind === "done" ? moment.gecko : undefined;
  const gain = gainOf({ ...linesOf(now), errand });
  const visit =
    errand === undefined && open !== undefined ? tortoiseVisit(now.nextEvening) : undefined;
  return {
    is: errand === undefined ? "done" : "done-errand",
    onWall: errand === undefined,
    ...(errand === undefined && gecko !== undefined && { gecko }),
    ...(gain !== undefined && { gain }),
    ...(open !== undefined && { lead: gain ? "Next time:" : "Done for now. Next time:" }),
    question: open?.question ?? "Done for now.",
    ...(visit !== undefined && { note: visit.setsOff, tortoise: "sets-off" }),
    ...(told !== undefined && { told }),
    large: oneMoreTalk(now),
    small: [],
  };
}

function afterWholeTalk(now: TodayNow, held: DiaryEntry & TalkHeld): TodayShown {
  const { open, nextAbility } = now.today;
  const gain = gainOf({ ...linesOf(now), errand: undefined });
  return {
    is: "done-whole-talk",
    onWall: false,
    lead: "Done for now.",
    question: held.isFromMemory
      ? "A whole talk, and you never opened Help."
      : "You held a whole talk.",
    held,
    ...(gain !== undefined && { gain }),
    ...(open !== undefined && { next: { ...open, recap: nextAbility ?? open.recap } }),
    large: oneMoreTalk(now),
    small: [],
  };
}

function linesOf({ lines }: TodayNow): Omit<LinesOfToday, "errand"> {
  return lines ?? { checked: [], wasSpoken: () => false };
}

/** After a Big Talk that waited, the Evening of this day is still to come. */
function oneMoreTalk({ today, length }: TodayNow): TodayButton {
  const how = today.state === "done" ? "one more" : "evening";
  return { words: anotherTalk, minutes: length, how };
}

function starting(minutes: Minutes): Pick<TodayShown, "large" | "small" | "asksLength"> {
  return {
    large: { words: startTalk, minutes, how: "evening" },
    asksLength: true,
    small: [],
  };
}

const startTalk = "Start the talk";

export const firstQuestion = "Somebody on your street would like to say hello.";

const placeNames: Readonly<Record<Place, string>> = {
  desk: "at Ploy’s desk",
  "lunch-two": "at lunch with Ploy",
  "lunch-four": "at lunch for four",
  market: "at the market",
  rain: "at the stall, in the rain",
  stall: "at the stall",
  closed: "at the stall",
  dinner: "at dinner at the stall",
  motorbike: "at the motorbike",
  "rain-ride": "on the motorbike, in the rain",
  traffic: "at a red light",
  door: "at the door",
  boxing: "in front of the house",
  "air-con": "at home",
  saturday: "out with Golf",
  umbrellas: "at the office",
  "bus-station": "at the bus station",
  salt: "at the stall",
  "ploys-home": "at Ploy’s home",
};
