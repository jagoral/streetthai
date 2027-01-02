import type { AnswerList, LineId } from "./lines.ts";
import type { Look, PersonId, Place, PlaceThing, ThingAt } from "./people.ts";

/** A plain string is an English sentence of the story. */
export type Turn =
  | string
  | Told
  | Large
  | Brief
  | Quote
  | Says
  | You
  | Teach
  | Choice
  | LineChoice
  | DayQuestion
  | AskedAgain
  | When
  | IfSaid
  | Remember
  | Closing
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
  readonly means?: Meanings;
  readonly seenAs?: SeenAs;
  readonly isToFamily?: true;
}

/** Other English for some of the lines, by their ids. */
export type Meanings = Readonly<Record<LineId, string>>;

/** Who somebody seems to be before the story says who it is. */
export interface SeenAs {
  readonly name: string;
  readonly from?: string;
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
  readonly isNeeded?: true;
  readonly means?: Meanings;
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
  readonly offers: Offers;
  /** Told right before the line that they chose. */
  readonly before?: Readonly<Partial<Record<Option, Turns>>>;
}

/**
 * `all`: those that can be played. `every`: the same, and while one of them can't be played the next of `firstOf` comes.
 * `known`: the first three that the Learner can say, or else the first three to say after the voice.
 */
export type Offers = "all" | "every" | "known";

/** Something that the story keeps in mind without asking for it. `when` reads it like a choice. */
export interface InMind<Option extends string = string> {
  readonly type: "in-mind";
  readonly id: string;
  readonly options: readonly Option[];
}

export interface Remember {
  readonly type: "remember";
  readonly choice: string;
  readonly option: string;
}

/** After "Done for now.", in the place of `done` of the Evening, for a way or a length that ends otherwise. */
export interface Closing {
  readonly type: "closing";
  readonly text: string;
}

/** A part for whoever has said this line before, and another one for whoever never has. */
export interface IfSaid extends SaidOrNever {
  readonly type: "if-said";
  readonly lines: Lines;
}

export interface SaidOrNever {
  readonly said: Turns;
  readonly never: Turns;
}

export interface When {
  readonly type: "when";
  readonly choice: string;
  readonly ways: Readonly<Record<string, Turns>>;
}

export interface WaysOfDay extends Readonly<Record<string, Turns>> {
  readonly unknown: Turns;
  /** Any answer without a way of its own. Left out: `unknown`. */
  readonly other?: Turns;
}

export interface Told {
  readonly type: "told";
  readonly parts: readonly (string | WordOf)[];
}

/** The one sentence of its screen that counts most. */
export interface Large {
  readonly type: "large";
  readonly text: string | Told;
}

/** A sentence that is too long for a low phone, with the one for it. A visit of one minute has only the shorter one. */
export interface Brief {
  readonly type: "brief";
  readonly text: string | Told;
  readonly brief: string | Told;
}

/** A sentence with a voice, for somebody who speaks on the screen of somebody else. */
export interface Quote {
  readonly type: "quote";
  readonly hears: Says;
  readonly text: string;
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
  /** For one minute. */
  readonly short: readonly One[];
  readonly long: readonly One[];
  /** For six minutes. Left out: the same as `long`. */
  readonly longest?: readonly One[];
  /** From three minutes on, when much is due or the Learner was away for a week. Left out: the same as `short`. */
  readonly withoutNew?: readonly One[];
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
  /** Left out: whoever has it wrong. */
  readonly to?: PersonId;
  /** What follows when the Learner lets it pass. */
  readonly nodded: Turns;
  /** After `nodded` the Learner tells them all the same, because the story needs it. Its last `go` leads there. */
  readonly tellsAfterAll?: true;
  readonly near?: NearMistake;
  /** In the place of all this while nobody has recorded what they say. */
  readonly instead: Turns;
}

/** They have one word of it wrong. One time in three they have it right. */
export interface NearMistake {
  readonly right: LineId;
  readonly spoke: Served;
  readonly whenRight: Turns;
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
  /** What the story keeps in mind once the plate was there. */
  readonly remembers?: Remember;
}

/** Under the two words that differ. */
export interface Served {
  readonly tells: string | Told | readonly string[];
  readonly go: string | Told;
}

export interface Note {
  readonly type: "note";
  readonly text: string;
}

export interface At extends Look {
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
  readonly asks: readonly (string | Large | Says)[];
  /** The pictures of the library. With them a word of the Learner's own fits, too. */
  readonly list?: AnswerList;
  /** Answers in whole sentences. */
  readonly answers: Readonly<Record<string, DayAnswer>>;
  /** What follows after a picture, a word of their own, or nothing that they want to say. */
  readonly after: Turns;
  /** What the way on without an answer says: "Just smile". Left out, the page has words for it. */
  readonly quiet?: string;
  /** *My Days* and the story don't keep what they answer. A line that they say for it counts like every other one. */
  readonly isPrivate?: true;
}

/** Somebody asks it once more, and the Learner answers from memory. Each of its answers is right. */
export interface AskedAgain {
  readonly type: "asked-again";
  readonly of: DayQuestion;
  /** Before both answers, in the first help. */
  readonly why?: string;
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
  /** Left out: whoever speaks there before it, or else after it. */
  readonly who?: PersonId;
}

/** Here the Big Talk of this Evening is held, or else `instead` comes. */
export interface BigTalkHere {
  readonly type: "big-talk-here";
  readonly instead: Written;
}

/** One visit of the story: written out whole, or both its ends, and the plan makes the middle. */
export type StoryScript = WholeStory | FramedStory;

export interface WholeStory extends StoryBase {
  readonly whole: Written;
  /** What the Learner wouldn't say on this Evening. When these are due, they wait for the next one. */
  readonly notTonight?: readonly LineId[];
  /** What this Evening tells by itself, such as "dish". No line that is due says anything about it. */
  readonly tellsOf?: readonly string[];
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

/** What *Today* shows until this visit starts. */
export interface BeforeVisit {
  /** Left out: the place where the visit begins. */
  readonly place?: Place;
  readonly things?: readonly PlaceThing[] | ThingsAfter;
  readonly isEvening?: boolean;
  /** What happened last time. With a colon at the end `said` stands under it. */
  readonly last: string;
  /** What the Learner said there: a line, or their answer to this question. */
  readonly said?: LineId | DayQuestion | LineChoice;
  readonly question: string;
  /** In their place when the Big Talk of this Evening can be held tonight. */
  readonly withBigTalk?: BeforeBigTalk;
}

/** What stands there after each answer. `unknown` is a phone that doesn't know it. */
export interface ThingsAfter {
  readonly choice: string;
  readonly ways: Readonly<Record<string, readonly PlaceThing[]>>;
}

export interface BeforeBigTalk {
  readonly last: string;
  readonly question: string;
}

/** The next Evening in another form. It counts as that Evening. */
export interface AfterAway {
  readonly afterDays: number;
  readonly place: Place;
  readonly today?: BeforeVisit;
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
  readonly errand?: ErrandCard;
}

/** A line that the Learner can use for real tomorrow. *Today* shows it after the visit, once they have said it. */
export interface ErrandCard {
  readonly line: LineId;
  /** "If you buy something tomorrow:" */
  readonly words: string;
}

export interface Opening extends OpenQuestion {
  readonly turns: Turns;
}

/** In each length of the Evening the Learner says `line`, so that `words` are true. */
export interface Ability {
  readonly line: LineId;
  /** "Tomorrow you tell a driver where you want to go." */
  readonly words: string;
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
  /** After "One more new line, and", with "all from memory" behind it. */
  readonly soon: string;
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
  /** Somebody comes or goes in it. It never stands in a scene where they are already, and comes first or last. */
  readonly moves?: "comes" | "goes";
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
  /** What is true, so that the Learner can know it: "You have just eaten." */
  readonly truth?: string;
  /** The only kinds of moments in which somebody would say it. Left out: all. */
  readonly fits?: readonly MomentKind[];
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

/** The way to an exchange at another place. It opens a visit, before the story of the Evening begins. */
export interface LookBack {
  /** "One day, at work." A place without one is never looked back to. */
  readonly to: Partial<Readonly<Record<Place, string>>>;
  /** The first Evening that can look back to this place. Before it nobody has been there. */
  readonly from: Partial<Readonly<Record<Place, number>>>;
  /** Who wanted to eat there, too, so that the Learner orders a dish which isn't theirs. Each comes once in a visit. */
  readonly ordersFor: OrdersForOthers;
  /** After it. */
  readonly back: string;
}

export interface OrdersForOthers {
  readonly place: Place;
  readonly to: PersonId;
  readonly reasons: readonly string[];
  /** What the one who cooks says to it. */
  readonly reply: LineId;
}

/** Where somebody of the street has time for an exchange that fits anywhere. */
export interface Meeting {
  readonly place: Place;
  readonly to: PersonId;
}

export type Speak = (lines: Lines | LineOf, instead?: string) => Says;

/**
 * An exchange with whoever is there. `undefined` where nobody would say it in this kind of moment: nobody asks at a red
 * light whether you would like to try some.
 */
export type Anywhere = (says: Speak, moment: MomentKind) => Turns | undefined;

export const momentKinds = [
  "at home",
  "at work",
  "at the stall",
  "at a table",
  "on the way",
  "on a ride",
] as const;

export type MomentKind = (typeof momentKinds)[number];

/** "meal: eaten". Two claims about the same thing that say something else never stand in one visit. */
export type Claim = `${string}: ${string}`;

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
  /** Left out: nobody to talk to. */
  readonly card?: ErrandCard;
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
  /** On *Today*, in the place of the question that stayed open so long ago. */
  readonly question?: string;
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
  /** Whom the Learner meets for an exchange that fits anywhere. They take turns. */
  readonly meetings: readonly [Meeting, ...Meeting[]];
  /** Before a line that the Learner chose in the library and that nobody in the street has a question for. */
  readonly chosenLine: string;
  readonly geckoLines: readonly string[];
  /** Around a line that comes back where the story is, when no exchange there has it. */
  readonly anywhere: Readonly<Record<LineId, Anywhere>>;
  /** The same for a line that answers with a picture. */
  readonly aboutPictures: Readonly<Record<AnswerList, (line: LineId) => Anywhere>>;
  /** Pictures that are no answer to where somebody was, such as "It was very hot." */
  readonly tellsNoPlace: readonly LineId[];
  /** What a line says about the Learner or the weather, such as "spice: none". */
  readonly claims: Readonly<Record<LineId, readonly Claim[]>>;
  readonly kindOfMoment: Readonly<Record<Place, MomentKind>>;
  readonly lookBack: LookBack;
  /** New lines in the order in which they come, once the next Big Talks have theirs. */
  readonly course: readonly Lines[];
  /** These don't come back before the Evening that stands beside them, however long they are due. */
  readonly rests: Readonly<Record<LineId, number>>;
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

/** They have another name until the story says who it is: `seen(says.golf("hello"), "A man at your door")`. */
export function seen(line: Says, name: string, from?: string): Says {
  return { ...line, seenAs: { name, ...(from !== undefined && { from }) } };
}

/** `meaning({ "paid-already": "It's paid already." }, says.cook("paid-already"))`, where the situation changes it. */
export function meaning<Line extends Says | You>(means: Meanings, line: Line): Line {
  return { ...line, means };
}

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

/** They leave out the polite word, because nobody says it to their own child. */
export function toFamily(line: Says): Says {
  return { ...line, isToFamily: true };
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

/** The story or a Big Talk can't do without it. So from three minutes on it is a new line also when much is due. */
export function needed(line: You): You {
  return { ...line, isNeeded: true };
}

/** For a line that somebody may have forgotten after a break. */
export function listenFirst(lines: Lines, asks?: string): You {
  return { type: "you", lines, isHeardFirst: true, ...(asks !== undefined && { asks }) };
}

export function lengths(ways: Omit<Lengths, "type">): Lengths;

export function lengths(ways: Omit<LengthsOf<WrittenTurn>, "type">): LengthsOf<WrittenTurn>;

export function lengths(ways: Omit<LengthsOf<WrittenTurn>, "type">): LengthsOf<WrittenTurn> {
  return { type: "lengths", ...ways };
}

export function firstOf(...ways: FirstOf["ways"]): FirstOf {
  return { type: "first-of", ways };
}

export function large(text: string | Told): Large {
  return { type: "large", text };
}

export function orBriefly(text: Brief["text"], brief: Brief["brief"]): Brief {
  return { type: "brief", text, brief };
}

export function quote(hears: Says, text: string): Quote {
  return { type: "quote", hears, text };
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

/** With two of them in a visit, the lines are shared between both. */
export const returnsHere: ReturnsHere = { type: "returns-here" };

export function returnsWith(who: PersonId): ReturnsHere {
  return { type: "returns-here", who };
}

export function bigTalkHere(instead: Written): BigTalkHere {
  return { type: "big-talk-here", instead };
}

/** A new line grows here. For whoever knows it already nothing happens. */
export function teach(lines: Lines): Teach {
  return { type: "teach", lines };
}

/** From here on the story is somewhere else, or the same place has other things in it. */
export function at<Where extends Place>(place: Where, ...things: readonly ThingAt<Where>[]): At {
  return { type: "at", place, things, isEvening: false };
}

/** It is late there, until the next `at`. */
export function inTheEvening(where: At): At {
  return { ...where, isEvening: true };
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

/** The Learner chooses by saying a line. */
export function chooseLine<Option extends string>(
  id: string,
  asks: string,
  options: Readonly<Record<Option, Lines>>,
  ways: ChoiceOfLines<Option> = {},
): LineChoice<Option> {
  return { type: "line-choice", id, asks, options, offers: "all", ...ways };
}

export function thingsAfter<Option extends string>(
  choice: LineChoice<Option>,
  ways: Readonly<Record<NoInfer<Option> | "unknown", readonly PlaceThing[]>>,
): ThingsAfter {
  return { choice: choice.id, ways };
}

export function inMind<Option extends string>(
  id: string,
  ...options: readonly Option[]
): InMind<Option> {
  return { type: "in-mind", id, options };
}

/** From now on the story takes this for what the Learner chose. */
export function remember<Option extends string>(
  choice: Choice<Option> | InMind<Option>,
  option: NoInfer<Option>,
): Remember {
  return { type: "remember", choice: choice.id, option };
}

export function closing(text: string): Closing {
  return { type: "closing", text };
}

export function ifSaid(lines: Lines, ways: SaidOrNever): IfSaid {
  return { type: "if-said", lines, ...ways };
}

/**
 * What follows from a choice, in this visit or any later one. `unknown` is a phone that doesn't know it. For a question
 * about the day each way is named by the id of a picture or an answer, and `unknown` is also every other answer.
 */
export function when<Option extends string>(
  choice: Choice<Option> | LineChoice<Option> | InMind<Option>,
  ways: Readonly<Record<NoInfer<Option> | "unknown", Turns>>,
): When;

export function when(choice: DayQuestion, ways: WaysOfDay): When;

export function when(
  choice: Choice | LineChoice | InMind | DayQuestion,
  ways: When["ways"] | WaysOfDay,
): When {
  return { type: "when", choice: choice.id, ways };
}

/** told`Only Ploy knows that you had ${word(dinner, "dinner")}.` */
export function told(parts: TemplateStringsArray, ...words: readonly (WordOf | string)[]): Told {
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

export function askedAgain(of: DayQuestion, words: Pick<AskedAgain, "why"> = {}): AskedAgain {
  return { type: "asked-again", of, ...words };
}

export function isLineOf(lines: Lines | LineOf): lines is LineOf {
  return typeof lines === "object" && "of" in lines;
}

export function linesOf(lines: Lines): readonly LineId[] {
  return typeof lines === "string" ? [lines] : lines;
}

interface StoryBase {
  readonly place: Place;
  /** Left out: what stayed open last time. */
  readonly today?: BeforeVisit;
  /** The Evening in other forms for whoever was away. Without one, `comebacks` come before it. */
  readonly afterAway?: readonly AfterAway[];
  /** `false`: he says nothing. Left out: one of `geckoLines`. */
  readonly gecko?: string | false;
}

type ChoiceOfLines<Option extends string> = Partial<
  Pick<LineChoice<NoInfer<Option>>, "offers" | "before">
>;

interface NumberOfEvening {
  readonly evening: number;
  /** What the Learner can do with this Evening, for the page after the one before it. */
  readonly ability?: Ability;
}

function speakerOf(who: PersonId): Speak {
  return (lines, instead) => ({
    type: "says",
    who,
    lines,
    ...(instead !== undefined && { instead }),
  });
}
