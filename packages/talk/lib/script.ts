import type { AnswerList, LineId } from "./lines.ts";
import type { PersonId, Place } from "./people.ts";

/** A plain string is an English sentence of the story. */
export type Turn =
  | string
  | Told
  | Says
  | You
  | Teach
  | Choice
  | LineChoice
  | DayQuestion
  | When
  | Extra
  | Lengths
  | FirstOf
  | Go
  | Deed
  | Mistaken
  | Plate
  | Note
  | At;

export type Turns = readonly Turn[];

/** One line, or several for the same place, the best first. The first one that can be played is played. */
export type Lines = LineId | readonly [LineId, ...LineId[]];

export interface Says {
  readonly type: "says";
  readonly who: PersonId;
  readonly lines: Lines | LineOf;
  readonly instead?: string;
  readonly isAgain?: true;
  /** Left out: open for whoever meets the line here, and behind a tap for everybody else. */
  readonly english?: "open" | "closed";
}

export interface You {
  readonly type: "you";
  readonly lines: Lines | LineOf;
  /** The page shows the situation only, and the English is the first help. */
  readonly isUnaided?: true;
  /** Right before the turn: "Ask her back:". Left out: "Tell her:", or "What do you tell her?" without the English. */
  readonly asks?: string;
  /** Before the English of the first help: "You told Golf something else." */
  readonly why?: string;
  /** The voice says it before the Learner does. */
  readonly isHeardFirst?: true;
}

export interface Teach {
  readonly type: "teach";
  readonly lines: Lines;
}

export interface Choice<Option extends string = string> {
  readonly type: "choice";
  readonly id: string;
  readonly asks: string;
  readonly options: Readonly<Record<Option, string>>;
}

export interface LineChoice<Option extends string = string> {
  readonly type: "line-choice";
  readonly id: string;
  readonly asks: string;
  readonly options: Readonly<Record<Option, Lines>>;
  readonly offers: "all" | "known";
}

export interface When {
  readonly type: "when";
  readonly choice: string;
  readonly ways: Readonly<Record<string, Turns>>;
}

export interface WaysOfDay extends Readonly<Record<string, Turns>> {
  readonly unknown: Turns;
}

export interface Told {
  readonly type: "told";
  readonly parts: readonly (string | WordOf)[];
}

/** The Learner's answer as English words, or `or` when the phone has no words for it. */
export interface WordOf {
  readonly asked: string;
  readonly or: string;
}

/** What the Learner said: its line, or a word of their own, large and silent. `or`: a phone that can't play or know it. */
export interface LineOf {
  readonly of: LineChoice | DayQuestion;
  readonly or: LineId;
}

export interface Extra {
  readonly type: "extra";
  readonly turns: Turns;
  readonly isInEveryLength?: true;
}

/** The same part of an Evening in other words. */
export interface LengthsOf<One> {
  readonly type: "lengths";
  /** For one minute, and for a visit without room for the new line of the Evening. */
  readonly short: readonly One[];
  readonly long: readonly One[];
  /** For six minutes. Left out: the same as `long`. */
  readonly longest?: readonly One[];
}

export type Lengths = LengthsOf<Turn>;

/** The first of these that can be played comes, for a second best line that needs other sentences around it. */
export interface FirstOf {
  readonly type: "first-of";
  readonly ways: readonly [Turns, ...Turns[]];
}

/** Ends a screen with one wide button. It says the next thing that happens in the street: "Open the door". */
export interface Go {
  readonly type: "go";
  readonly words: string;
}

/** Two things that the Learner could do after a voice. What they do shows whether they understood it. */
export interface Deed {
  readonly type: "deed";
  readonly hears: Says;
  readonly asks: string;
  /** The sentence between the voice and the question. */
  readonly situation?: string;
  readonly fits: string;
  readonly other: string;
  /** What follows from the other one. Then the talk goes on as for everybody. */
  readonly otherwise: Turns;
}

/** Somebody in the story has the Learner wrong. */
export interface Mistaken {
  readonly type: "mistaken";
  readonly hears: Says;
  readonly believes: string;
  /** The sentences under the voice, before the Learner acts. */
  readonly situation: readonly string[];
  readonly answer: You;
  /** What follows when the Learner lets it pass. */
  readonly nodded: Turns;
  /** In the place of all this while nobody has recorded what they say. */
  readonly instead: Turns;
}

/** Somebody serves what the Learner told before, and one word is different. One time in three it is the same. */
export interface Plate {
  readonly type: "plate";
  readonly who: PersonId;
  readonly of: DayQuestion;
  readonly situation: readonly string[];
  readonly believes: string;
  readonly spoke: Served;
  readonly nodded: Served;
}

/** Under the two words that differ. */
export interface Served {
  readonly tells: string | Told;
  readonly go: string | Told;
}

export interface Note {
  readonly type: "note";
  readonly text: string;
}

export interface At {
  readonly type: "at";
  readonly place: Place;
}

export interface DayQuestion extends DayQuestionScript {
  readonly type: "day-question";
  readonly id: string;
}

/** A question about the Learner's real day. Whatever is true must fit. */
export interface DayQuestionScript {
  /** The kinds take turns, so that two visits in a row don't ask the same. */
  readonly about: "day" | "taste" | "plans" | "memories" | "news";
  /** A sentence before it, and the question itself. */
  readonly asks: readonly (string | Says)[];
  /** The pictures of the library. With them a word of the Learner's own fits, too. */
  readonly list?: AnswerList;
  /** Answers in whole sentences. */
  readonly answers: Readonly<Record<string, DayAnswer>>;
  /** What follows after a picture, a word of their own, or nothing that they want to say. */
  readonly after: Turns;
}

export interface DayAnswer {
  /** What the page shows, and what the street tells on. Left out, the page shows the English of `say`. */
  readonly words?: string;
  /** A voice beside the words, such as what somebody answered in real life. */
  readonly hear?: Says;
  /** What the Learner says once they chose it. */
  readonly say?: Lines;
  readonly after: Turns;
}

/** A part of an Evening that is written out whole. */
export type WrittenTurn = Turn | LengthsOf<WrittenTurn> | BeatMark | ReturnsHere | BigTalkHere;

export type Written = readonly WrittenTurn[];

export interface BeatMark {
  readonly type: "beat";
  readonly beat: "answer" | "your-day" | "comes-back" | "you-ask" | "stays-open";
}

/** Here somebody can ask for the lines that are due. */
export interface ReturnsHere {
  readonly type: "returns-here";
}

/** Here the Big Talk of this Evening is held, or else `instead` comes. */
export interface BigTalkHere {
  readonly type: "big-talk-here";
  readonly instead: Turns;
}

/** One visit of the story: written out whole, or both its ends, and the plan makes the middle. */
export type StoryScript = WholeStory | FramedStory;

export interface WholeStory extends StoryBase {
  readonly whole: Written;
  readonly opens: OpenQuestion | "nothing";
}

export interface FramedStory extends StoryBase {
  /** Answers what stayed open last time. */
  readonly answer: Turns;
  /** Left out, the plan takes one, if it can of another kind than last time. */
  readonly yourDay?: DayQuestion;
  /** The new lines of this Evening from three minutes on, before all others. */
  readonly teaches?: readonly Lines[];
  /** When the story needs a question of its own there. Left out, the plan offers one or two. */
  readonly youAsk?: Turns;
  /** In the place of the three beats in the middle. Only the first Evening has one. */
  readonly firstTalk?: Turns;
  readonly opens: Opening | "nothing";
}

/** The next Evening in another form. It counts as that Evening. */
export interface AfterAway {
  readonly afterDays: number;
  readonly place: Place;
  readonly whole: Written;
  readonly opens: OpenQuestion;
  readonly gecko?: string;
}

/** What stays open until the next visit. */
export interface OpenQuestion {
  readonly question: string;
  /** One sentence for whoever comes back after a week, or on another phone. */
  readonly recap: string;
  /** Before the question in *Today*: "Golf brought you mango, and you told him:". Left out, it is `recap`. */
  readonly last?: string;
  /** What the Learner said there. It stands under `last`. */
  readonly said?: LineId;
  /** After "Done for now.": "Only Ploy heard what you had before." */
  readonly done?: string;
  /** The question is what they know. So in this visit, and in one more talk after it, they don't show it. */
  readonly keepsQuiet?: readonly PersonId[];
}

export interface Opening extends OpenQuestion {
  readonly turns: Turns;
}

export type EveningScript = StoryScript & NumberOfEvening;

/** Visits between two Evenings, only on days in a row. */
export interface DaysBetween {
  readonly id: string;
  /** The number of the Evening before them. */
  readonly afterEvening: number;
  readonly days: readonly [StoryScript, ...StoryScript[]];
  /** Told at the start of the next Evening to whoever missed a day of them. */
  readonly skipped: Turns;
}

/**
 * A whole talk from memory. It comes on its Evening in three or six minutes, when the Learner has met each of its lines.
 * Otherwise it waits for "One more talk now" on any later day.
 */
export interface BigTalk {
  readonly id: string;
  readonly title: string;
  readonly evening: number;
  readonly place: Place;
  readonly turns: Turns;
  /** After "Done for now.": "Your first whole talk is in My days." */
  readonly done: string;
}

/** A few turns around one line of the Learner, in which the line arrives, comes back, or asks somebody. */
export interface Exchange {
  readonly place: Place;
  readonly turns: Turns;
  /** The Learner asks, and somebody answers. */
  readonly isQuestion?: true;
}

/**
 * What somebody has wrong about the Learner. They ask or offer something that shows it: you have eaten, and the cook
 * calls "Come and eat!". Or they speak for the Learner and get it nearly right: Ploy orders the same dish for you, with
 * the wrong meat. The Learner sets it right with their own line, or lets it pass. Nobody tells that line on, because
 * Thai leaves out the "I", and then it is about the one who speaks.
 */
export interface Belief {
  /** One of them says it. */
  readonly who: readonly [PersonId, ...PersonId[]];
  readonly line: LineId;
  /** English for the page, such as "You have eaten nothing." */
  readonly believes: string;
  /** One sentence before it, where the line alone doesn't show why they say it. */
  readonly situation?: string;
  /** They speak for the Learner or serve them, and get one word wrong. */
  readonly near?: Near;
}

/** One time in three they have it right, and then they say this. */
export interface Near {
  readonly right: LineId;
}

/** How somebody serves what the Learner orders: the near lines of an order are orders, too. */
export interface SameOrder {
  /** How the id of every order begins. */
  readonly orderIdPrefix: string;
  readonly who: readonly [PersonId, ...PersonId[]];
  readonly situation: string;
  readonly believes: string;
}

/** Why the Learner says something to somebody. `words` fit before every line, wherever that person is. */
export interface LeadIn {
  readonly place: Place;
  readonly to: PersonId;
  readonly words: string;
}

/** Something that comes next in the Learner's real life, and what the street wants to know about it afterwards. */
export interface Errand {
  readonly id: string;
  readonly words: string;
  /** Its turns are a small rehearsal. */
  readonly opens: Opening;
  /** How it went, in the next visit. */
  readonly news: DayQuestion;
  /** The way on after "I didn't ask", as good as the others. Nobody asks why. */
  readonly notThisTime: Turns;
}

/** A talk that comes once, in place of a question about the day. */
export interface SmallTalk {
  readonly id: string;
  readonly fromEvening: number;
  readonly needs?: SameAnswer | TalkBefore;
  readonly place: Place;
  readonly turns: Turns;
}

/** The Learner gave the same answer so many times in a row. */
export interface SameAnswer {
  readonly question: string;
  readonly times: number;
}

/** Another small talk was held so many visits ago. */
export interface TalkBefore {
  readonly talk: string;
  readonly visitsAgo: number;
}

/** What the street says to whoever was away. Of several that fit, the one with the most days comes. */
export interface Comeback {
  readonly afterDays: number;
  /** The first Evening on which it makes sense. */
  readonly fromEvening: number;
  /** Before the sentence of what was open. */
  readonly first: Turns;
  /** After the Learner's own last line. */
  readonly after: Turns;
  readonly gecko?: string;
}

export interface Scripts {
  readonly evenings: readonly EveningScript[];
  readonly between: readonly DaysBetween[];
  readonly bigTalks: readonly BigTalk[];
  readonly smallTalks: readonly SmallTalk[];
  readonly dayQuestions: readonly DayQuestion[];
  readonly exchanges: readonly Exchange[];
  /** What the street can have wrong about a line of the Learner, the best first. */
  readonly beliefs: Readonly<Record<LineId, readonly Belief[]>>;
  readonly sameOrder: SameOrder;
  /** "No, no" in the voice of the Learner. It stands before the line that sets something right. */
  readonly softNo: LineId;
  readonly errands: readonly Errand[];
  readonly comebacks: readonly Comeback[];
  /** The first beat of a visit that has nothing else to tell. */
  readonly quietStart: Turns;
  /** Around a line that no exchange has. They take turns. */
  readonly leadIns: readonly [LeadIn, ...LeadIn[]];
  readonly geckoLines: readonly string[];
  /** New lines in the order in which they come, once the next Big Talks have theirs. */
  readonly course: readonly Lines[];
}

/**
 * `says.golf("im-good#1", "Golf is fine, he says.")`. `instead` is told while none of the lines can be played. Without it
 * everything that this is a part of is left out.
 */
export const says: Readonly<Record<PersonId, Speak>> = {
  ploy: speakerOf("ploy"),
  cook: speakerOf("cook"),
  somebody: speakerOf("somebody"),
  driver: speakerOf("driver"),
  golf: speakerOf("golf"),
  landlady: speakerOf("landlady"),
  mint: speakerOf("mint"),
  beam: speakerOf("beam"),
  bank: speakerOf("bank"),
  daughter: speakerOf("daughter"),
  seller: speakerOf("seller"),
  guest: speakerOf("guest"),
  colleague: speakerOf("colleague"),
};

/** An old line of the story plays again, and the page says so. */
export function again(line: Says): Says {
  return { ...line, isAgain: true };
}

/** Its English stands there at once, also for whoever has met the line: what it meant shows now. */
export function withEnglish(line: Says): Says {
  return { ...line, english: "open" };
}

/** Its English waits for a tap, also for whoever is new to the line: what they do next shows whether they got it. */
export function closed(line: Says): Says {
  return { ...line, english: "closed" };
}

/** The plan decides how the Learner says it: it grows, they hear it first, or it is checked. */
export function you(lines: Lines | LineOf, asks?: string): You {
  return { type: "you", lines, ...(asks !== undefined && { asks }) };
}

/**
 * They find out themselves what to say: somebody has just asked, or the sentence before shows it. Whoever has never
 * said the line gets it as a new one.
 */
export function answer(lines: Lines | LineOf, words: Pick<You, "asks" | "why"> = {}): You {
  return { type: "you", lines, isUnaided: true, ...words };
}

/** For a line that somebody may have forgotten after a break. */
export function listenFirst(lines: Lines, asks: string): You {
  return { type: "you", lines, isHeardFirst: true, asks };
}

export function lengths<One extends WrittenTurn>(
  ways: Omit<LengthsOf<One>, "type">,
): LengthsOf<One> {
  return { type: "lengths", ...ways };
}

export function firstOf(...ways: FirstOf["ways"]): FirstOf {
  return { type: "first-of", ways };
}

/** Ends the screen. Without it the button only says "Go on". */
export function go(words: string): Go {
  return { type: "go", words };
}

export function deed(hears: Says, script: Omit<Deed, "type" | "hears" | "asks">): Deed {
  return { type: "deed", hears, asks: "What do you do?", ...script };
}

export function mistaken(hears: Says, script: Omit<Mistaken, "type" | "hears">): Mistaken {
  return { type: "mistaken", hears, ...script };
}

export function plate(of: DayQuestion, script: Omit<Plate, "type" | "of">): Plate {
  return { type: "plate", of, ...script };
}

/** The word of the plate that wasn't ordered: told`So tonight you eat ${servedWord}.` */
export const servedWord: WordOf = { asked: "served", or: "that" };

export function beat(name: BeatMark["beat"]): BeatMark {
  return { type: "beat", beat: name };
}

export const returnsHere: ReturnsHere = { type: "returns-here" };

export function bigTalkHere(instead: Turns): BigTalkHere {
  return { type: "big-talk-here", instead };
}

/** A new line grows here. For whoever knows it already nothing happens. */
export function teach(lines: Lines): Teach {
  return { type: "teach", lines };
}

/** From here on the story is somewhere else. */
export function at(place: Place): At {
  return { type: "at", place };
}

/** Left out in a visit of one minute, and when it can't be played. Nothing later may need it. */
export function extra(...turns: Turn[]): Extra {
  return { type: "extra", turns };
}

/** Left out only while it can't be played. Nothing later may need it. */
export function ifRecorded(...turns: Turn[]): Extra {
  return { type: "extra", turns, isInEveryLength: true };
}

/** One sentence on culture that two sources call sure. */
export function note(text: string): Note {
  return { type: "note", text };
}

/** A choice is a constant. Put it where it is made, and give the same constant to `when` or `word` later. */
export function choose<Option extends string>(
  id: string,
  asks: string,
  options: Readonly<Record<Option, string>>,
): Choice<Option> {
  return { type: "choice", id, asks, options };
}

/**
 * The Learner chooses by saying a line. `known` offers the first three that they can say. When they can say none, it
 * offers the first three to say after the voice.
 */
export function chooseLine<Option extends string>(
  id: string,
  asks: string,
  options: Readonly<Record<Option, Lines>>,
  offers: "all" | "known" = "all",
): LineChoice<Option> {
  return { type: "line-choice", id, asks, options, offers };
}

/**
 * What follows from a choice, in this visit or any later one. `unknown` is a phone that doesn't know it. For a question
 * about the day each way is named by the id of a picture or an answer, and `unknown` is also every other answer.
 */
export function when<Option extends string>(
  choice: Choice<Option> | LineChoice<Option>,
  ways: Readonly<Record<NoInfer<Option> | "unknown", Turns>>,
): When;

export function when(choice: DayQuestion, ways: WaysOfDay): When;

export function when(choice: Choice | LineChoice | DayQuestion, ways: When["ways"]): When {
  return { type: "when", choice: choice.id, ways };
}

/** told`Only Ploy knows that you had ${word(dinner, "dinner")}.` */
export function told(parts: TemplateStringsArray, ...words: readonly WordOf[]): Told {
  return {
    type: "told",
    parts: parts.flatMap((part, index) => {
      const next = words[index];
      return next === undefined ? [part] : [part, next];
    }),
  };
}

export function word(of: Choice | LineChoice | DayQuestion, or: string): WordOf {
  return { asked: of.id, or };
}

/** `says.driver(lineOf(dinner, "word-noodles"))`: somebody else says what the Learner said. */
export function lineOf(of: LineChoice | DayQuestion, or: LineId): LineOf {
  return { of, or };
}

export function dayQuestion(id: string, script: DayQuestionScript): DayQuestion {
  return { type: "day-question", id, ...script };
}

export function isLineOf(lines: Lines | LineOf): lines is LineOf {
  return typeof lines === "object" && "of" in lines;
}

export function linesOf(lines: Lines): readonly LineId[] {
  return typeof lines === "string" ? [lines] : lines;
}

interface StoryBase {
  readonly place: Place;
  /** The Evening in other forms for whoever was away. Without one, `comebacks` come before it. */
  readonly afterAway?: readonly AfterAway[];
  /** `false`: he says nothing. Left out: one of `geckoLines`. */
  readonly gecko?: string | false;
}

interface NumberOfEvening {
  readonly evening: number;
}

type Speak = (lines: Lines | LineOf, instead?: string) => Says;

function speakerOf(who: PersonId): Speak {
  return (lines, instead) => ({
    type: "says",
    who,
    lines,
    ...(instead !== undefined && { instead }),
  });
}
