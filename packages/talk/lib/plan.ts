import {
  dueAnywhere,
  dueOn,
  middleParts,
  mostOldLines,
  muchIsDue,
  newLinesIn,
  returnsBesideBigTalk,
  type AskBack,
} from "./beats.ts";
import { attempt, compile, ownLine, place, story, type Workshop } from "./compile.ts";
import { compileEnding, openWith } from "./ending.ts";
import { noClaims, withClaims } from "./claims.ts";
import type { LineId } from "./lines.ts";
import type { PersonId } from "./people.ts";
import type { TalkRecord } from "./record.ts";
import { begin } from "./run.ts";
import { withOtherLines } from "./other-line.ts";
import { ownLinesIn, ownLinesOfStory } from "./script-lines.ts";
import type { AfterAway, BigTalk, FramedStory, OpenQuestion, Turns, WholeStory } from "./script.ts";
import {
  compileComeback,
  compileFrame,
  compileNews,
  daysAway,
  daysUntilComeback,
  formOf,
  openBefore,
  recapOf,
  storyOf,
  type CompiledComeback,
  type StoryForm,
  type StoryOfVisit,
} from "./story.ts";
import {
  returnsOnFirstDay,
  stepsIn,
  visitVersion,
  type Minutes,
  type Part,
  type Planned,
  type Visit,
} from "./visit.ts";
import type { TalkWorld } from "./world.ts";
import { compileBigTalk, compileWritten, hasPlaceForTalk, type TalkOfEvening } from "./written.ts";

export interface StartOptions {
  readonly record: TalkRecord;
  readonly world: TalkWorld;
  readonly minutes: Minutes;
  /** From 0 up to 1, as `Math.random` gives it. Read only here, never during the visit. */
  readonly random: () => number;
  /** "Learn it now": these come as the next new lines, in three and six minutes also when much is due. */
  readonly learnNow?: readonly LineId[];
  /** "Never ask me to speak". No turn waits for speech, and what the Learner does counts alone. */
  readonly isSilent?: boolean;
  /** Plans the Evening again that the Learner left. What they said in it still counts. */
  readonly isAnew?: boolean;
}

/**
 * Starts the next Evening, planned whole. One that the Learner left less than seven days ago goes on where they left it.
 * After a finished one the next Evening starts, so call it from a tap and never while a page renders. One more talk that
 * the Learner left ends here, and what they said in it still counts.
 */
export function startEvening(options: StartOptions): TalkRecord {
  const { record, world, isAnew = false } = options;
  if (!isAnew && isLeft(record, world)) return goingOn(options);
  return begin(record, planEvening(withOwed(options)), world.day);
}

/**
 * "One more talk now", at any time and without a limit. A Big Talk that waits comes first. The story and what stays open
 * don't move. An Evening that the Learner left goes on instead, and so does one more talk that they left today.
 */
export function startOneMore(options: StartOptions): TalkRecord {
  const { record, world } = options;
  if (isOneMoreLeft(record, world) || isLeft(record, world)) return goingOn(options);
  return begin(record, planOneMore(withOwed(options)), world.day);
}

export interface TalkAgain extends Omit<StartOptions, "isAnew"> {
  /** The id of a Big Talk that the Learner has held before. */
  readonly talk: string;
}

/**
 * "Have this talk again" in *My Days*. The story and what stays open don't move. An Evening that the Learner left begins
 * from its start after it, and what they said in it still counts. `undefined` while the talk has a line that can't be
 * played, or one that they have never said.
 */
export function startTalkAgain({ talk: id, ...options }: TalkAgain): TalkRecord | undefined {
  const now = withOwed(options);
  const talk = now.world.scripts.bigTalks.find((one) => one.id === id);
  if (talk === undefined || !canBeHeld(openShop(now, now.world.evening - 1), talk))
    return undefined;
  return begin(options.record, planOneMore(now, talk), options.world.day);
}

/** "Never ask me to speak" was switched while a visit runs. It counts for every turn that isn't over. */
export function withSilence(record: TalkRecord, isSilent: boolean): TalkRecord {
  const { visit } = record;
  if (visit === null || visit.isSilent === isSilent) return record;
  return { ...record, visit: { ...visit, isSilent } };
}

export function isLeft(record: TalkRecord, world: TalkWorld): boolean {
  const { visit, street } = record;
  return (
    visit !== null &&
    isOpen(visit, world) &&
    visit.evening === nextEvening(record, world) &&
    daysAway(street, world) < daysUntilComeback
  );
}

export function isOneMoreLeft({ visit }: TalkRecord, world: TalkWorld): boolean {
  return (
    visit !== null &&
    isOpen(visit, world) &&
    visit.evening === null &&
    visit.plannedOn === world.day
  );
}

export function nextEvening({ owed, street }: TalkRecord, { evening }: TalkWorld): number {
  const done = owed.flatMap((fact) => (fact.kind === "evening" ? [fact.evening + 1] : []));
  return Math.max(evening, (street.open?.evening ?? 0) + 1, ...done);
}

export function bigTalksAhead({ scripts, held }: TalkWorld): readonly BigTalk[] {
  return scripts.bigTalks
    .filter(({ id }) => !held.has(id))
    .toSorted((one, other) => one.evening - other.evening);
}

export function linesOfTalk(shop: Workshop, talk: BigTalk): readonly LineId[] {
  const planned = linesPlanned({ ...shop, isTrial: true, leastTimes: new Map() }, talk);
  return planned ?? ownLinesOf(shop, talk.turns);
}

export function canBeHeld(shop: Workshop, talk: BigTalk): boolean {
  const isSaid = (line: LineId) => !shop.world.memory.knownLine(line).isNew;
  return linesPlanned(shop, talk)?.every(isSaid) ?? false;
}

export function openShop(options: StartOptions, metUpTo: number): Workshop {
  const { world, minutes, random, learnNow = [], record } = options;
  const { scripts, voice } = world;
  const shop: Workshop = {
    world,
    street: record.street,
    minutes,
    random,
    metUpTo,
    wishes: new Set(),
    mayBeNew: new Set(),
    course: [],
    neededForTalks: [],
    keepsQuiet: keptQuietSince(world, metUpTo),
    leastTimes: new Map(),
    answersTo: new Map(),
    hasRoomForNew: hasRoomForNew(options, metUpTo),
    newLines: 0,
    isBack: daysAway(record.street, world) >= daysUntilComeback,
    repeatsNew: true,
  };
  const isNew = (line: LineId) =>
    world.memory.knownLine(line).isNew && world.library.lengthOf({ line, voice }) !== undefined;
  const trial: Workshop = { ...shop, isTrial: true, leastTimes: new Map() };
  const course = scripts.course.flatMap((lines) => ownLine(trial, lines) ?? []);
  const soon = bigTalksAhead(world).filter(({ evening }) => evening <= metUpTo + eveningsToLearnIt);
  const tonight = scripts.evenings.find((one) => one.evening === metUpTo);
  const teaches = tonight !== undefined && "teaches" in tonight ? (tonight.teaches ?? []) : [];
  const planned = [
    ...teaches.flatMap((lines) => ownLine(trial, lines) ?? []),
    ...soon.flatMap((talk) => linesOfTalk(trial, talk)),
    ...course,
  ];
  const wishes = learnNow.filter(isNew);
  const neededForTalks = minutes === 1 || shop.isBack ? [] : linesNeededForTalks(trial);
  const inAnyCase = [...wishes, ...neededForTalks.slice(0, 1)];
  return {
    ...shop,
    course,
    neededForTalks,
    wishes: new Set(wishes),
    mayBeNew: new Set(
      shop.hasRoomForNew ? [...wishes, ...planned.filter(isNew), ...inAnyCase] : inAnyCase,
    ),
    newLines: newLinesOf(options, metUpTo, inAnyCase.length),
  };
}

export function withOwed<Options extends Pick<StartOptions, "record" | "world">>(
  options: Options,
): Options {
  const { record, world } = options;
  const held = record.owed.flatMap((fact) => (fact.kind === "big-talk" ? [fact.talk] : []));
  return {
    ...options,
    world: {
      ...world,
      evening: nextEvening(record, world),
      held: new Set([...world.held, ...held]),
    },
  };
}

function linesPlanned(shop: Workshop, talk: BigTalk): readonly LineId[] | undefined {
  const planned = compileBigTalk(shop, talk);
  const lines = planned?.flatMap((turn) => (turn.is === "line" ? [turn.use.line] : []));
  return lines && [...new Set(lines)];
}

function goingOn({ record, isSilent = false }: StartOptions): TalkRecord {
  return withSilence(record, isSilent);
}

function keptQuietSince({ scripts }: TalkWorld, evening: number): ReadonlySet<PersonId> {
  const last = scripts.evenings.find((one) => one.evening === evening);
  return quietIn(last?.opens ?? "nothing");
}

function quietIn(opens: OpenQuestion | "nothing"): ReadonlySet<PersonId> {
  return new Set(opens === "nothing" ? [] : opens.keepsQuiet);
}

function ownLinesOf(shop: Workshop, turns: Turns): readonly LineId[] {
  return [...new Set(ownLinesIn(turns).flatMap((lines) => ownLine(shop, lines) ?? []))];
}

function isOpen({ now, version, voice }: Visit, world: TalkWorld): boolean {
  return version === visitVersion && voice === world.voice && now.kind !== "done";
}

interface PlannedStoryOfVisit {
  readonly parts: readonly Part[];
  readonly tellsStory: boolean;
  readonly newLines: number;
  readonly gecko: string | undefined;
}

function planEvening(options: StartOptions): Visit {
  const { world, record } = options;
  const { street } = record;
  const { evening } = world;
  const away = daysAway(street, world);
  const told = storyOf(world, street, evening, away);
  const form = told && formOf(world, told, away);
  const opens = form?.opens;
  const shop: Workshop = {
    ...openShop(options, evening),
    ...(opens && { keepsQuiet: quietIn(opens) }),
  };
  const planned =
    (told && form && planStory(shop, { told, form, away, bigTalk: tonightsTalk(shop) })) ??
    planWithoutStory(shop, away);
  return visitOf(shop, {
    isSilent: options.isSilent ?? false,
    evening,
    tellsStory: planned.tellsStory && told?.isEvening === true,
    between: planned.tellsStory ? (told?.between ?? null) : null,
    newLines: planned.newLines,
    gecko: planned.gecko ?? geckoOf(shop, planned.tellsStory ? form : undefined),
    parts: planned.parts,
    place: form?.place ?? "desk",
  });
}

function tonightsTalk(shop: Workshop): TalkOfEvening {
  const { world, minutes, isBack } = shop;
  const talk = world.scripts.bigTalks.find(
    ({ id, evening }) => evening === world.evening && !world.held.has(id),
  );
  if (talk === undefined) return { held: undefined, missing: [] };
  if (minutes > 1 && !isBack && canBeHeld(shop, talk)) return { held: talk, missing: [] };
  const isMissing = (line: LineId) => world.memory.knownLine(line).isNew;
  return { held: undefined, missing: linesOfTalk(shop, talk).filter(isMissing) };
}

interface StoryNow {
  readonly told: StoryOfVisit;
  readonly form: StoryForm;
  readonly away: number;
  readonly bigTalk: TalkOfEvening;
}

function planStory(shop: Workshop, now: StoryNow): PlannedStoryOfVisit | undefined {
  return "whole" in now.form ? planWhole(shop, now.form, now) : planFrame(shop, now.form, now);
}

function planWhole(
  shop: Workshop,
  form: WholeStory | AfterAway,
  now: StoryNow,
): PlannedStoryOfVisit | undefined {
  const { told } = now;
  const bigTalk = hasPlaceForTalk(form) ? now.bigTalk : { ...now.bigTalk, held: undefined };
  const written = { ...shop, repeatsNew: false };
  const before = beforeStory(shop, now);
  const parts = attempt(written, (tried) => compileWritten(tried, form, bigTalk));
  if (before === undefined || parts === undefined) {
    return form === told.script ? undefined : planStory(shop, { ...now, form: told.script });
  }
  const { opens } = form;
  const ending = compileEnding(shop, {
    evening: eveningThatOpens(shop, told),
    opens,
    turns: [],
    place: undefined,
    done: bigTalk.held?.done ?? (opens === "nothing" ? undefined : opens.done),
    hasRoomForErrand: false,
  });
  return {
    parts: [{ beat: "answer", turns: before.turns }, ...parts, ending],
    tellsStory: true,
    newLines: shop.minutes === 1 ? shop.newLines : asManyAsWritten,
    gecko: before.comeback?.gecko,
  };
}

interface BeforeStory {
  readonly turns: readonly Planned[];
  readonly comeback: CompiledComeback | undefined;
  readonly hasAskedNews: boolean;
}

function beforeStory(
  shop: Workshop,
  { told, form, away }: Omit<StoryNow, "bigTalk">,
): BeforeStory | undefined {
  const { world, street } = shop;
  const skipped = attempt(shop, (tried) => compile(tried, told.skipped, { grows: "nothing" }));
  if (skipped === undefined) return undefined;
  const isWrittenForIt = "afterDays" in form;
  const comeback = isWrittenForIt ? undefined : compileComeback(shop, away, true);
  const ownLife = street.open?.evening === null ? compileNews(shop) : undefined;
  const isNextOne = (street.open?.evening ?? 0) === world.evening - 1;
  const recap =
    isWrittenForIt || comeback !== undefined || isNextOne
      ? undefined
      : recapOf(world, world.evening);
  return {
    turns: [
      ...(comeback?.turns ?? []),
      ...(ownLife ?? []),
      ...(recap === undefined ? [] : [story(recap)]),
      ...(skipped.length === 0 ? [] : [place(form.place), ...skipped]),
    ],
    comeback,
    hasAskedNews: ownLife !== undefined,
  };
}

function planFrame(
  shop: Workshop,
  script: FramedStory,
  now: StoryNow,
): PlannedStoryOfVisit | undefined {
  const { told, bigTalk: ready } = now;
  const before = beforeStory(shop, now);
  const made = attempt(shop, (tried) => compileFrame(tried, script));
  if (before === undefined || made === undefined) return undefined;
  const { firstTalk, opens } = script;
  const bigTalk = firstTalk === undefined ? ready.held : undefined;
  const newLines =
    firstTalk === undefined
      ? Math.max(bigTalk === undefined ? shop.newLines : 0, taughtIn(shop, script))
      : asManyAsWritten;
  const newInStory = ownLinesOf(shop, [...script.answer, ...(script.youAsk ?? [])]).filter((line) =>
    shop.mayBeNew.has(line),
  ).length;
  const middle =
    firstTalk !== undefined
      ? firstTalkPart(shop, firstTalk)
      : bigTalk !== undefined
        ? bigTalkParts(shop, bigTalk)
        : middleParts(shop, {
            newLines,
            newInStory,
            answersMayBeNew: newLines > taughtIn(shop, script) && shop.neededForTalks.length === 0,
            storyQuestion: script.yourDay,
            hasAskedNews: before.hasAskedNews,
            storyAsks: script.youAsk && storysQuestion(shop, script.youAsk),
            returnsFirst: [],
            besides: new Set([
              ...(before.comeback?.lastLine ?? []),
              ...ownLinesOf(shop, script.answer),
            ]),
          });
  const ending = compileEnding(shop, {
    evening: eveningThatOpens(shop, told),
    opens,
    turns: made.opens,
    place: script.place,
    done: bigTalk?.done ?? (opens === "nothing" ? undefined : opens.done),
    hasRoomForErrand: bigTalk === undefined && shop.minutes > 1,
  });
  return {
    parts: [{ beat: "answer", turns: [...before.turns, ...made.answer] }, ...middle, ending],
    tellsStory: true,
    newLines,
    gecko: before.comeback?.gecko,
  };
}

function taughtIn(shop: Workshop, { teaches = [] }: FramedStory): number {
  if (!shop.hasRoomForNew || shop.minutes === 1) return 0;
  return teaches.filter((lines) => shop.mayBeNew.has(ownLine(shop, lines) ?? "")).length;
}

function linesNeededForTalks(shop: Workshop): readonly LineId[] {
  const { world, metUpTo } = shop;
  const missing = new Set<LineId>();
  let needed: readonly LineId[] = [];
  for (const talk of bigTalksAhead(world).filter(({ evening }) => evening > metUpTo)) {
    const stories = world.scripts.evenings.filter(
      ({ evening }) => evening >= metUpTo && evening < talk.evening,
    );
    for (const line of linesOfTalk(shop, talk)) {
      const isInStory = () => stories.some((one) => ownLinesOfStory(one).includes(line));
      if (world.memory.knownLine(line).isNew && !isInStory()) missing.add(line);
    }
    if (missing.size >= (talk.evening - metUpTo) * newLinesADay) needed = [...missing];
  }
  return needed;
}

function bigTalkParts(shop: Workshop, talk: BigTalk): readonly Part[] {
  const due = dueAnywhere(shop, {
    besides: new Set(linesOfTalk(shop, talk)),
    notTonight: [],
    askedInVisit: new Set(),
    said: withClaims(shop.world, noClaims, linesOfTalk(shop, talk)),
    saidEarlier: noClaims,
    earlier: [],
    tells: [],
    placesLeft: 1,
    mistakes: 0,
    missing: new Set(),
    room: returnsBesideBigTalk,
  });
  return [
    { beat: "comes-back", turns: due },
    { beat: "big-talk", turns: compileBigTalk(shop, talk) ?? [] },
  ];
}

function planWithoutStory(shop: Workshop, away: number): PlannedStoryOfVisit {
  const { street, world, minutes } = shop;
  const { newLines } = shop;
  const comeback = compileComeback(shop, away, false);
  const ownLife = street.open?.evening === null ? compileNews(shop) : undefined;
  const answer = [...(comeback?.turns ?? []), ...(ownLife ?? [])];
  const quietStart =
    answer.length > 0 ? [] : (compile(shop, world.scripts.quietStart, { grows: "nothing" }) ?? []);
  const middle = middleParts(shop, {
    newLines,
    newInStory: 0,
    answersMayBeNew: shop.neededForTalks.length === 0,
    storyQuestion: undefined,
    hasAskedNews: ownLife !== undefined,
    storyAsks: undefined,
    returnsFirst: [],
    besides: new Set(comeback?.lastLine),
  });
  const ending = compileEnding(shop, {
    evening: world.evening,
    opens: undefined,
    turns: [],
    place: undefined,
    done: undefined,
    hasRoomForErrand: minutes > 1,
  });
  return {
    parts: [{ beat: "answer", turns: [...answer, ...quietStart] }, ...middle, ending],
    tellsStory: false,
    newLines,
    gecko: comeback?.gecko,
  };
}

function eveningThatOpens({ world }: Workshop, { isEvening }: StoryOfVisit): number {
  return isEvening ? world.evening : world.evening - 1;
}

function planOneMore(options: StartOptions, again?: BigTalk): Visit {
  const { world, record } = options;
  const { street } = record;
  const shop = openShop(options, world.evening - 1);
  const open = openBefore(world, street, world.evening);
  const waiting = bigTalksAhead(world).find(
    (talk) => talk.evening < world.evening && canBeHeld(shop, talk),
  );
  const bigTalk = again ?? waiting;
  const done = again === undefined ? waiting?.done : undefined;
  const { newLines } = shop;
  const today = street.today.day === world.day ? street.today.lines : [];
  const returnsFirst = today
    .filter(({ returns }) => returns < returnsOnFirstDay)
    .map(({ line }) => line);
  const middle: readonly Part[] =
    bigTalk === undefined
      ? middleParts(shop, {
          newLines,
          newInStory: 0,
          answersMayBeNew: shop.neededForTalks.length === 0,
          storyQuestion: undefined,
          hasAskedNews: true,
          storyAsks: undefined,
          returnsFirst,
          besides: new Set(),
        })
      : [{ beat: "big-talk", turns: compileBigTalk(shop, bigTalk) ?? [] }];
  return visitOf(shop, {
    isSilent: options.isSilent ?? false,
    evening: null,
    tellsStory: false,
    between: null,
    newLines,
    gecko: null,
    parts: [...middle, { beat: "stays-open", turns: [openWith(open, done)] }],
    place: bigTalk?.place ?? "desk",
  });
}

interface VisitParts extends Pick<
  Visit,
  "isSilent" | "evening" | "tellsStory" | "between" | "gecko" | "place"
> {
  readonly newLines: number;
  readonly parts: readonly Part[];
}

function visitOf(shop: Workshop, { newLines, parts: planned, ...rest }: VisitParts): Visit {
  const parts = withOtherLines(shop, planned);
  const { minutes, world, leastTimes, metUpTo, isBack } = shop;
  return {
    ...rest,
    explains: metUpTo <= eveningsWithHints ? "always" : isBack ? "first" : "never",
    lastTurn: null,
    version: visitVersion,
    minutes,
    voice: world.voice,
    plannedOn: world.day,
    at: 0,
    beat: parts[0]?.beat ?? "answer",
    things: [],
    isEvening: false,
    told: [],
    now: { kind: "story", go: null },
    rest: parts,
    newLeft: newLines,
    oldLeft: mostOldLines,
    again: [],
    said: [],
    to: null,
    asks: null,
    asksHelped: null,
    leastTimes: Object.fromEntries(leastTimes),
    servedWord: null,
    held: null,
    closing: null,
    isFromMemory: true,
    step: 1,
    steps: stepsIn(parts),
    chosen: null,
  };
}

function storysQuestion(shop: Workshop, youAsk: Turns): AskBack | undefined {
  const turns = attempt(shop, (tried) => compile(tried, youAsk, { grows: "wanted" }));
  return turns && { turns, lines: ownLinesOf(shop, youAsk) };
}

function firstTalkPart(shop: Workshop, turns: Turns): readonly Part[] {
  const planned = compile(shop, turns, { grows: "anything" }) ?? [];
  return [{ beat: "first-talk", turns: [...planned, { is: "once-more" }, { is: "once-more" }] }];
}

function geckoOf({ world, street }: Workshop, form: StoryForm | undefined): string | null {
  const { geckoLines } = world.scripts;
  if (form?.gecko === false) return null;
  return form?.gecko ?? geckoLines[street.visits % Math.max(1, geckoLines.length)] ?? null;
}

function hasRoomForNew({ record, world }: StartOptions, metUpTo: number): boolean {
  return (
    checkedDue(world, metUpTo).length < muchIsDue &&
    daysAway(record.street, world) < daysUntilComeback
  );
}

function checkedDue(world: TalkWorld, metUpTo: number): readonly LineId[] {
  const { memory, library, voice } = world;
  return dueOn(world, metUpTo)
    .filter((line) => memory.knownLine(line).isChecked)
    .filter((line) => library.lengthOf({ line, voice }) !== undefined);
}

function newLinesOf(options: StartOptions, metUpTo: number, wishes: number): number {
  const { record, world, minutes } = options;
  const most = newLinesIn[minutes];
  const hasRoom = hasRoomForNew(options, metUpTo);
  if (minutes > 1) return hasRoom ? most : Math.min(wishes, most);
  const { today, lastDay } = record.street;
  const hadOneLastTime = today.lines.length > 0 && today.day === lastDay;
  const isFree = checkedDue(world, metUpTo).length <= mostDueBesideNewInOneMinute;
  return hasRoom && isFree && !hadOneLastTime ? most : 0;
}

const asManyAsWritten = 99;

const mostDueBesideNewInOneMinute = 2;

const newLinesADay = 0.7;

const eveningsWithHints = 3;

const eveningsToLearnIt = 14;
