import {
  attempt,
  believed,
  compile,
  compileDayQuestion,
  isPlayable,
  optionOf,
  chosenByLearner,
  ownLine,
  place,
  story,
  whoSpeaks,
  type Here,
  type PlacedTurns,
  type Setting,
  type Workshop,
} from "./compile.ts";
import { beliefsIn, canBeBelieved, isBelievedAgain } from "./checks.ts";
import {
  contradicts,
  lasting,
  lastingLines,
  linesOfExchange,
  noClaims,
  toldLines,
  withClaims,
  type Claims,
} from "./claims.ts";
import { namedIn } from "./planned-lines.ts";
import { answerWith } from "./answers.ts";
import { answerLists, type LineId } from "./lines.ts";
import { isMet, placeOf, placeOnWalk } from "./people.ts";
import { ownLinesIn, ownLinesOfScripts, peopleIn, readOnce } from "./script-lines.ts";
import {
  linesOf,
  says,
  you,
  type DayQuestion,
  type Exchange,
  type SmallTalk,
  type Turns,
} from "./script.ts";
import type { KnownLine, TalkWorld } from "./world.ts";
import { compileNews } from "./story.ts";
import type {
  Minutes,
  Part,
  Planned,
  PlannedExchange,
  PlannedOption,
  StreetMemory,
} from "./visit.ts";

export function middleParts(shop: Workshop, middle: Middle): readonly Part[] {
  const { minutes, hasRoomForNew } = shop;
  const room = roomBeside(shop, {
    ofStory: hasRoomForNew ? middle.newLines : 0,
    besideIt: hasRoomForNew ? 0 : middle.newLines,
  });
  const questions = questionsOf(shop, middle).slice(0, minutes === 6 ? 2 : 1);
  const asked = middle.storyAsks ?? askBack(shop, middle.besides);
  const besides = new Set([...middle.besides, ...asked.lines]);
  const arriving = [...shop.mayBeNew]
    .filter((line) => !besides.has(line))
    .slice(0, Math.max(0, middle.newLines - middle.newInStory))
    .map((line) => exchangeWith(shop, line) ?? alone(shop, line));
  const waiting = neediestFirst(shop, middle.returnsFirst, besides);
  const returning = returnsOf(shop, {
    lines: [...waiting, ...practiceFor(shop, new Set([...besides, ...waiting]), waiting.length)],
    room,
    beliefs: beliefsIn[minutes] - middle.newLines,
    said: saidIn(shop, [...middle.besides], [...questions.flat(), ...asked.turns]),
  });
  const onceMore = Array.from(
    { length: minutes === 1 || !hasRoomForNew ? 0 : middle.newLines },
    () => ({ is: "once-more" }) as const,
  );
  const isLater = returning.length < 2;
  const [first = [], ...others] = arriving.map((one) => asExchange(one, "new-place"));
  const half = Math.ceil(returning.length / 2);
  const old = returning.map((one) => asExchange(one, "old-place"));
  return [
    { beat: "your-day", turns: questions.flat() },
    {
      beat: "comes-back",
      turns: [
        ...first,
        ...old.slice(0, half).flat(),
        ...others.flat(),
        ...old.slice(half).flat(),
        ...(isLater ? [] : onceMore),
      ],
    },
    { beat: "you-ask", turns: [...asked.turns, ...(isLater ? onceMore : [])] },
  ];
}

export function dueAnywhere(shop: Workshop, due: Due): readonly Planned[] {
  const { wished, ...waiting } = { ...waitingFor(shop, due), said: due.said };
  return inExchanges(
    wished.map((line) => exchangeWith(shop, line) ?? alone(shop, line)),
    returnsOf(shop, waiting),
  );
}

/** What comes back where the story is, and what has a reason only at another place. That opens the visit as a look back. */
export function dueHere(shop: Workshop, due: Due, here: Here): DueHere {
  const { wished, lines, room, beliefs } = waitingFor(shop, due);
  const newest = newLinesOfLastTime(shop);
  const heard = new Set(due.askedInVisit);
  const isNotHeard = ({ turns }: PlacedTurns) =>
    questionsIn(turns).every((line) => !heard.has(line));
  let { said, saidEarlier } = due;
  const isToBeSaid = (one: PlacedTurns) => isNotHeard(one) && !isAgainst(shop, said, one);
  const hear = ({ turns }: PlacedTurns) => {
    for (const question of questionsIn(turns)) heard.add(question);
    said = withClaims(shop.world, said, linesOfExchange(shop.world, turns));
  };
  const reasonsHere = (line: LineId) =>
    [
      exchangeWith(shop, line, { here, fits: isToBeSaid }),
      exchangeAnywhere(shop, line, here),
    ].flatMap((way) => way ?? []);
  const earlier: ExchangeOfLine[] = [];
  const addEarlier = (line: LineId): boolean => {
    if (due.earlier.length + earlier.length >= mostLookBacks[shop.minutes]) return false;
    const isFromEarlier = (away: PlacedTurns) =>
      away.place !== here.place &&
      canLookBackTo(shop, away) &&
      isNotHeard(away) &&
      ![...due.earlier, ...earlier].some((one) => isSameMove(one, away)) &&
      !isAgainst(shop, lasting(said), away) &&
      !isAgainst(shop, saidEarlier, away);
    const away =
      exchangeWith(shop, line, { fits: isFromEarlier }) ??
      exchangeOfSomebody(shop, line, { from: earlier.length, fits: isFromEarlier });
    if (away === undefined) {
      const ordered = [...due.earlier, ...earlier].filter(({ isForOther }) => isForOther).length;
      const order = due.tells.includes("dish") ? undefined : orderForOther(shop, line, ordered);
      if (order === undefined) return false;
      earlier.push(order);
      return true;
    }
    const told = linesOfExchange(shop.world, away.turns);
    for (const question of questionsIn(away.turns)) heard.add(question);
    said = withClaims(shop.world, said, lastingLines(shop.world, told));
    saidEarlier = withClaims(shop.world, saidEarlier, told);
    earlier.push(away);
    return true;
  };
  const arriving = wished.flatMap((line) => {
    const made = reasonsHere(line).find(isToBeSaid);
    if (made === undefined) return addEarlier(line) ? [] : [alone(shop, line)];
    hear(made);
    return [made];
  });
  const arrivingEarlier = earlier.length;
  const returning: ExchangeOfLine[] = [];
  const isFull = () => returning.length + earlier.length - arrivingEarlier >= room;
  let left = beliefs;
  const waiting: LineId[] = [];
  for (const line of lines) {
    if (isFull()) break;
    const belief = left > 0 ? beliefBy(shop, line, here) : undefined;
    const ways = [...(belief === undefined ? [] : [belief]), ...reasonsHere(line)];
    const made =
      ways.find(isToBeSaid) ?? (isOnlyChosen(shop, line) ? alone(shop, line) : undefined);
    if (made !== undefined) {
      hear(made);
      if (made.turns.some(isBelieved)) left -= 1;
      returning.push(made);
    } else if (!newest.includes(line) || !addEarlier(line)) waiting.push(line);
  }
  for (const line of waiting) {
    if (!isFull()) addEarlier(line);
  }
  return { turns: inExchanges(arriving, returning), earlier };
}

export interface ExchangeOfLine extends PlacedTurns {
  readonly line: LineId;
  readonly isForOther?: true;
}

export interface DueHere {
  readonly turns: readonly Planned[];
  readonly earlier: readonly ExchangeOfLine[];
}

/** The look backs of a visit, before its story: place after place, and then back to today. */
export function lookingBack(
  shop: Workshop,
  earlier: readonly ExchangeOfLine[],
): readonly Planned[] {
  const { to, back } = shop.world.scripts.lookBack;
  return inOrderOfDay(earlier).flatMap((one, index, all) => {
    const words = one.place === all[index - 1]?.place ? undefined : to[one.place];
    const turns = [
      place(one.place),
      ...(words === undefined ? [] : [story(words)]),
      ...one.turns,
      ...(index === all.length - 1 ? [story(back)] : []),
    ];
    return asExchange(
      { ...one, turns },
      shop.world.memory.knownLine(one.line).isNew ? "new-place" : "old-place",
    );
  });
}

export interface Due {
  readonly besides: ReadonlySet<LineId>;
  readonly notTonight: readonly LineId[];
  readonly askedInVisit: ReadonlySet<LineId>;
  readonly said: Claims;
  /** The same for a look back, which is about another time of the day. */
  readonly saidEarlier: Claims;
  readonly earlier: readonly ExchangeOfLine[];
  /** What the story tells by itself, such as "dish". */
  readonly tells: readonly string[];
  readonly placesLeft: number;
  readonly mistakes: number;
  readonly missing: ReadonlySet<LineId>;
  readonly room: number;
}

export interface Middle {
  readonly newLines: number;
  readonly newInStory: number;
  readonly answersMayBeNew: boolean;
  readonly storyQuestion: DayQuestion | undefined;
  readonly hasAskedNews: boolean;
  readonly storyAsks: AskBack | undefined;
  readonly returnsFirst: readonly LineId[];
  readonly besides: ReadonlySet<LineId>;
}

export interface AskBack {
  readonly lines: readonly LineId[];
  readonly turns: readonly Planned[];
}

export function dueOn({ memory, scripts }: TalkWorld, evening: number): readonly LineId[] {
  return memory.due().filter((line) => (scripts.rests[line] ?? 0) <= evening);
}

export interface NewLines {
  readonly ofStory: number;
  readonly besideIt: number;
}

export function roomBeside(shop: Workshop, { ofStory, besideIt }: NewLines): number {
  const room = roomForReturns(shop);
  if (shop.minutes === 1) return shop.newLines > 0 && ofStory + besideIt > 0 ? 0 : room;
  if (shop.hasRoomForNew) {
    const isMany = Math.max(0, ofStory + besideIt - mostNewBesideAllOld[shop.minutes]);
    const newest = newLinesOfLastTime(shop).length;
    return Math.max(0, room - besideIt - Math.min(isMany, Math.max(0, room - besideIt - newest)));
  }
  const places = ofStory + besideIt * oldLinesForNewOne[shop.minutes];
  return Math.max(0, room - places);
}

export function newBesideStory(
  shop: Workshop,
  { besides, missing }: Pick<Due, "besides" | "missing">,
): readonly LineId[] {
  return [...shop.mayBeNew]
    .filter((line) => (shop.wishes.has(line) || missing.has(line)) && !besides.has(line))
    .slice(0, shop.newLines);
}

export function questionsIn(turns: readonly Planned[]): readonly LineId[] {
  const before = turns.findIndex(({ is }) => is === "line");
  return turns.slice(0, before).flatMap((turn) => (turn.is === "voice" ? [turn.line] : []));
}

export function isBelieved(turn: Planned): boolean {
  return turn.is === "line" && turn.use.use === "check" && turn.use.belief !== null;
}

export const newLinesIn = { 1: 1, 3: 1, 6: 2 } as const satisfies Record<Minutes, number>;

export const mostOldLines = 8;

export const muchIsDue = 9;

/** In three minutes each new line after the second takes the place of an old one, so that the Evening keeps its length. */
const mostNewBesideAllOld = { 3: 2, 6: Number.POSITIVE_INFINITY } as const;

const oldLinesForNewOne = { 3: 4, 6: 2 } as const;

export const returnsBesideBigTalk = 1;

function beliefBy(shop: Workshop, line: LineId, here: Here): ExchangeOfLine | undefined {
  const isNewest = newLinesOfLastTime(shop).includes(line);
  if (isNewest || !isToBeBelieved(shop, line)) return undefined;
  const found = attempt(shop, (tried) => {
    const belief = believed(tried, line, here);
    return belief?.place === here.place ? belief : undefined;
  });
  return found && { ...found, line };
}

interface WaitingLines extends Omit<Returning, "said"> {
  readonly wished: readonly LineId[];
}

function waitingFor(
  shop: Workshop,
  { besides, notTonight, mistakes, missing, room, placesLeft }: Due,
): WaitingLines {
  const wished = newBesideStory(shop, { besides, missing });
  const waiting = neediestFirst(shop, [], new Set([...besides, ...wished, ...notTonight]));
  const most = Math.max(0, Math.min(room, waiting.length));
  return {
    wished,
    lines: waiting,
    room: Math.ceil(most / placesLeft),
    beliefs: beliefsIn[shop.minutes] - mistakes,
  };
}

function inExchanges(
  arriving: readonly ExchangeOfLine[],
  returning: readonly ExchangeOfLine[],
): readonly Planned[] {
  return [
    ...arriving.flatMap((one) => asExchange(one, "new-place")),
    ...returning.flatMap((one) => asExchange(one, "old-place")),
  ];
}

interface Returning {
  readonly lines: readonly LineId[];
  readonly room: number;
  readonly beliefs: number;
  readonly said: Claims;
}

function returnsOf(
  shop: Workshop,
  { lines, room, beliefs, said: before }: Returning,
): readonly ExchangeOfLine[] {
  const newest = newLinesOfLastTime(shop);
  const returning: ExchangeOfLine[] = [];
  let left = beliefs;
  let said = before;
  for (const line of lines) {
    if (returning.length >= room) break;
    const isFitting = (one: PlacedTurns) => !isAgainst(shop, said, one);
    const belief =
      left > 0 && !newest.includes(line) && isToBeBelieved(shop, line)
        ? attempt(shop, (tried) => believed(tried, line))
        : undefined;
    const isBelief = belief !== undefined && isFitting(belief);
    const reasons = isBelief
      ? [belief]
      : [
          exchangeWith(shop, line, { fits: isFitting }),
          exchangeOfSomebody(shop, line, { from: returning.length, fits: isFitting }),
        ];
    const made =
      reasons.flatMap((one) => one ?? []).find(isFitting) ??
      (isOnlyChosen(shop, line) ? alone(shop, line) : undefined);
    if (made === undefined) continue;
    if (isBelief) left -= 1;
    said = withClaims(shop.world, said, linesOfExchange(shop.world, made.turns));
    returning.push({ ...made, line });
  }
  const isNewest = ({ line }: ExchangeOfLine) => Number(newest.includes(line));
  return inOrderOfDay(returning).toSorted((one, other) => isNewest(other) - isNewest(one));
}

/** Along the walk, and at each place whoever comes is first and whoever goes is last. */
function inOrderOfDay(all: readonly ExchangeOfLine[]): readonly ExchangeOfLine[] {
  const order = ({ moves }: ExchangeOfLine) => (moves === "comes" ? 0 : moves === "goes" ? 2 : 1);
  return all.toSorted(
    (one, other) => placeOnWalk(one.place) - placeOnWalk(other.place) || order(one) - order(other),
  );
}

/** Nobody in the street has a question for this line. The Learner took it from the library themselves. */
function isOnlyChosen({ world }: Workshop, line: LineId): boolean {
  const isAnswer = answerLists.some((list) => answerWith(world.library, list, line) !== undefined);
  return !isAnswer && !ownLinesOfScripts(world.scripts).includes(line);
}

function alone(shop: Workshop, line: LineId): ExchangeOfLine {
  const [{ place: where }] = shop.world.scripts.meetings;
  return { line, place: where, turns: chosenByLearner(shop, line) };
}

/** A dish for somebody else says nothing about the Learner, so it fits beside each other dish. */
function orderForOther(shop: Workshop, line: LineId, index: number): ExchangeOfLine | undefined {
  const { ordersFor } = shop.world.scripts.lookBack;
  const { place: where, to, reasons, reply } = ordersFor;
  const reason = reasons[index];
  const isDish = answerWith(shop.world.library, "dishes", line) !== undefined;
  if (reason === undefined || !isDish || !isMet(to, shop.metUpTo)) return undefined;
  const turns = attempt(shop, (tried) =>
    compile(tried, [reason, you(line), says[to](reply)], { grows: "wanted", only: line, to }),
  );
  return turns && { line, place: where, turns, isForOther: true };
}

/** Two people can't both be the first at a place, and nobody goes twice. */
function isSameMove(one: PlacedTurns, other: PlacedTurns): boolean {
  return one.moves !== undefined && one.moves === other.moves && one.place === other.place;
}

function canLookBackTo({ world, metUpTo }: Workshop, { place: where }: PlacedTurns): boolean {
  const { to, from } = world.scripts.lookBack;
  return to[where] !== undefined && metUpTo >= (from[where] ?? 0);
}

function exchangeOfSomebody(
  shop: Workshop,
  line: LineId,
  { from, fits = () => true }: WantedOfSomebody,
): ExchangeOfLine | undefined {
  const met = shop.world.scripts.meetings.filter(
    ({ to }) => isMet(to, shop.metUpTo) && !shop.keepsQuiet.has(to),
  );
  const start = (shop.street.visits + from) % Math.max(1, met.length);
  for (const { place: where, to } of [...met.slice(start), ...met.slice(0, start)]) {
    const made = exchangeAnywhere(shop, line, { place: where, who: to });
    if (made !== undefined && fits(made)) {
      return { ...made, turns: [place(where), ...made.turns] };
    }
  }
  return undefined;
}

function isAgainst({ world }: Workshop, said: Claims, { turns }: PlacedTurns): boolean {
  return contradicts(world, said, linesOfExchange(world, turns));
}

function saidIn({ world }: Workshop, lines: readonly LineId[], turns: readonly Planned[]): Claims {
  return withClaims(world, noClaims, [...lines, ...toldLines(world.scripts, namedIn(turns))]);
}

function isToBeBelieved({ world, street }: Workshop, line: LineId): boolean {
  const known = world.memory.knownLine(line);
  const today = street.today.day === world.day ? street.today.lines : [];
  const grown = today.find((one) => one.line === line);
  return grown === undefined ? canBeBelieved(known) : isBelievedAgain(grown.returns);
}

function neediestFirst(
  shop: Workshop,
  today: readonly LineId[],
  besides: ReadonlySet<LineId>,
): readonly LineId[] {
  const { memory, saved = [] } = shop.world;
  const isOld = (line: LineId) => !memory.knownLine(line).isChecked;
  const comesBack = dueOn(shop.world, shop.metUpTo);
  const due = comesBack.filter((line) => !isOld(line));
  const newest = newLinesOfLastTime(shop).filter((line) => due.includes(line));
  const [longest, ...others] = due;
  const weakest = others
    .toReversed()
    .toSorted((one, other) => memory.knownLine(one).steps - memory.knownLine(other).steps);
  const inNeed = shop.isBack || longest === undefined ? due : [longest, ...weakest];
  const old = comesBack.filter(isOld);
  const mine = saved.filter(
    (line) => old.includes(line) || lastShown(shop.street, `line:${line}`) < 0,
  );
  return [...new Set([...today, ...newest, ...inNeed, ...mine, ...old])].filter(
    (line) => !besides.has(line) && canBeSaid(shop, line),
  );
}

function newLinesOfLastTime({ world, street }: Workshop): readonly LineId[] {
  return street.today.day === world.day ? [] : street.today.lines.map(({ line }) => line);
}

function roomForReturns({ hasRoomForNew, minutes }: Workshop): number {
  return hasRoomForNew ? returnsIn[minutes] : returnsWithoutNew[minutes];
}

function questionsOf(
  shop: Workshop,
  { storyQuestion, hasAskedNews, answersMayBeNew }: Middle,
): readonly (readonly Planned[])[] {
  const { world, street } = shop;
  const { dayQuestions, smallTalks } = world.scripts;
  const made: (readonly Planned[])[] = [];
  const add = (turns: readonly Planned[] | undefined) => {
    if (turns !== undefined) made.push(turns);
  };
  if (!hasAskedNews) add(compileNews(shop));
  const setting: Setting = { grows: answersMayBeNew ? "wanted" : "nothing" };
  if (storyQuestion !== undefined) add(askedAtPlace(shop, storyQuestion, setting));
  const small = smallTalks.find((talk) => fitsNow(talk, street, shop.metUpTo));
  if (small !== undefined) {
    const key = `talk:${small.id}`;
    const turns = attempt(shop, (tried) => compile(tried, small.turns, { grows: "wanted" }));
    if (turns !== undefined) add([{ is: "mark", key }, place(small.place), ...turns]);
  }
  const lastKind = lastAbout(dayQuestions, street);
  const waiting = dayQuestions
    .filter((one) => one.id !== storyQuestion?.id && one.about !== storyQuestion?.about)
    .filter((one) => hasMetAll([one], shop))
    .toSorted(
      (one, other) =>
        canAnswerNow(shop, other) - canAnswerNow(shop, one) ||
        Number(one.about === lastKind) - Number(other.about === lastKind) ||
        lastShown(street, `question:${one.id}`) - lastShown(street, `question:${other.id}`),
    );
  for (const question of waiting) {
    if (made.length >= 2) break;
    add(askedAtPlace(shop, question, setting));
  }
  return made;
}

function canAnswerNow({ minutes, world }: Workshop, { list, answers }: DayQuestion): number {
  if (minutes > 1 || list !== undefined) return 1;
  const known = Object.values(answers).some(
    ({ say }) =>
      say !== undefined && linesOf(say).some((line) => !world.memory.knownLine(line).isNew),
  );
  return Number(known);
}

function lastAbout(
  questions: readonly DayQuestion[],
  street: StreetMemory,
): DayQuestion["about"] | undefined {
  const asked = questions.filter(({ id }) => lastShown(street, `question:${id}`) >= 0);
  const [last] = asked.toSorted(
    (one, other) =>
      lastShown(street, `question:${other.id}`) - lastShown(street, `question:${one.id}`),
  );
  return last?.about;
}

function askedAtPlace(
  shop: Workshop,
  question: DayQuestion,
  setting: Setting,
): readonly Planned[] | undefined {
  const turns = attempt(shop, (tried) => compileDayQuestion(tried, question, setting));
  const [asker] = question.asks.flatMap(whoSpeaks);
  return turns && [...(asker === undefined ? [] : [place(placeOf(asker))]), ...turns];
}

function fitsNow(
  { id, fromEvening, needs }: SmallTalk,
  street: StreetMemory,
  evening: number,
): boolean {
  if (evening < fromEvening || lastShown(street, `talk:${id}`) >= 0) return false;
  if (needs === undefined) return true;
  if ("question" in needs) return (street.answers[needs.question]?.times ?? 0) >= needs.times;
  const before = lastShown(street, `talk:${needs.talk}`);
  return before >= 0 && street.visits - before >= needs.visitsAgo;
}

interface Wanted {
  readonly here?: Here;
  readonly fits?: (one: PlacedTurns) => boolean;
}

interface WantedOfSomebody extends Pick<Wanted, "fits"> {
  readonly from: number;
}

function exchangeWith(
  shop: Workshop,
  line: LineId,
  { here, fits = () => true }: Wanted = {},
): ExchangeOfLine | undefined {
  const setting: Setting = { grows: "wanted", only: line };
  const isHere = ({ place: where, turns, moves }: Exchange) =>
    here === undefined ||
    (moves === undefined &&
      where === here.place &&
      peopleIn(turns).every((who) => who === here.who));
  for (const exchange of exchangesAround(shop, line).filter(isHere)) {
    const turns = attempt(shop, (tried) => compile(tried, exchange.turns, setting));
    if (turns === undefined) continue;
    const { place: where, moves } = exchange;
    const made = { line, place: where, turns: [place(where), ...turns], ...(moves && { moves }) };
    if (fits(made)) return made;
  }
  return undefined;
}

function exchangeAnywhere(
  shop: Workshop,
  line: LineId,
  { place: where, who }: Here,
): ExchangeOfLine | undefined {
  const { anywhere, aboutPictures, kindOfMoment } = shop.world.scripts;
  const list = answerLists.find((one) => answerWith(shop.world.library, one, line) !== undefined);
  const means = list && answerWith(shop.world.library, list, line)?.means;
  const hasPlace = exchangesAround(shop, line).length > 0;
  const around =
    anywhere[line] ?? (list === undefined || hasPlace ? undefined : aboutPictures[list](line));
  const script = around?.(says[who], kindOfMoment[where]);
  if (script === undefined) return undefined;
  const setting: Setting = {
    grows: "wanted",
    only: line,
    to: who,
    ...(means !== undefined && anywhere[line] === undefined && { means: { [line]: means } }),
  };
  const turns = attempt(shop, (tried) => compile(tried, script, setting));
  return turns && { line, place: where, turns };
}

function asExchange(
  { line, turns }: ExchangeOfLine,
  needs: PlannedExchange["needs"],
): readonly Planned[] {
  return [{ is: "exchange", line, needs, turns: [{ is: "mark", key: `line:${line}` }, ...turns] }];
}

function hasMetAll(turns: Turns, { metUpTo }: Workshop): boolean {
  return peopleIn(turns).every((who) => isMet(who, metUpTo));
}

const ownLineIdsIn = readOnce((turns: Turns) => ownLinesIn(turns).flatMap(linesOf));

/** In the order of the scripts. */
function exchangesWith(
  exchanges: readonly Exchange[],
  lines: ReadonlySet<LineId>,
): readonly Exchange[] {
  const [only] = lines;
  const known = exchangesByLine.get(exchanges) ?? sortedByLine(exchanges);
  exchangesByLine.set(exchanges, known);
  if (lines.size === 1 && only !== undefined) return known.get(only) ?? [];
  return exchanges.filter(({ turns }) => ownLineIdsIn(turns).some((one) => lines.has(one)));
}

function sortedByLine(exchanges: readonly Exchange[]): ExchangesByLine {
  const found = new Map<LineId, readonly Exchange[]>();
  for (const exchange of exchanges) {
    for (const line of new Set(ownLineIdsIn(exchange.turns))) {
      found.set(line, [...(found.get(line) ?? []), exchange]);
    }
  }
  return found;
}

type ExchangesByLine = ReadonlyMap<LineId, readonly Exchange[]>;

const exchangesByLine = new WeakMap<readonly Exchange[], ExchangesByLine>();

function exchangesAround(shop: Workshop, line: LineId): readonly Exchange[] {
  const { world, street } = shop;
  const { ownLines = {}, scripts } = world;
  const written = Object.keys(ownLines).filter((one) => ownLines[one] === line);
  const same = (ownLines[line] ?? line) === line ? [line] : [];
  const fitting = exchangesWith(scripts.exchanges, new Set([...same, ...written])).filter(
    ({ turns }) => hasMetAll(turns, shop),
  );
  const start = fitting.length === 0 ? 0 : street.visits % fitting.length;
  return [...fitting.slice(start), ...fitting.slice(0, start)];
}

function practiceFor(
  shop: Workshop,
  besides: ReadonlySet<LineId>,
  waiting: number,
): readonly LineId[] {
  const { world, street, course, minutes } = shop;
  return course
    .filter((line) => {
      const { isNew, isDue } = world.memory.knownLine(line);
      return !isNew && !isDue && !besides.has(line) && canBeSaid(shop, line);
    })
    .toSorted((one, other) => lastShown(street, `line:${one}`) - lastShown(street, `line:${other}`))
    .slice(0, Math.max(0, returnsWithPractice[minutes] - waiting));
}

function canBeSaid(shop: Workshop, line: LineId): boolean {
  return isPlayable({ ...shop, leastTimes: new Map() }, { line, voice: shop.world.voice });
}

function askBack(shop: Workshop, besides: ReadonlySet<LineId>): AskBack {
  const { world, street, minutes } = shop;
  const { scripts, memory } = world;
  const questions = scripts.exchanges
    .filter(({ isQuestion, turns }) => isQuestion && hasMetAll(turns, shop))
    .flatMap((exchange) => {
      const [lines] = ownLinesIn(exchange.turns);
      const line = lines && ownLine({ ...shop, leastTimes: new Map() }, lines);
      return line === undefined || besides.has(line) ? [] : [{ exchange, line }];
    })
    .toSorted(
      (one, other) =>
        rankOf(memory.knownLine(other.line)) - rankOf(memory.knownLine(one.line)) ||
        lastShown(street, `ask:${one.line}`) - lastShown(street, `ask:${other.line}`),
    );
  const options: PlannedOption[] = [];
  for (const { exchange, line } of questions) {
    if (options.length === (minutes === 1 ? 1 : 2)) break;
    if (options.some((option) => option.id === line)) continue;
    const setting: Setting = { grows: "nothing", only: line };
    const turns = attempt(shop, (tried) => compile(tried, exchange.turns, setting));
    if (turns === undefined) continue;
    const marks = [`ask:${line}`, `line:${line}`].map((key) => ({ is: "mark", key }) as const);
    const after = [...marks, place(exchange.place), ...turns];
    options.push(optionOf(line, { line, after }));
  }
  const [only, second] = options;
  if (only === undefined) return { lines: [], turns: [] };
  return {
    lines: options.map(({ id }) => id),
    turns:
      second === undefined ? only.after : [{ is: "choice", id: null, asks: whatToAsk, options }],
  };
}

function rankOf({ isNew, isDue }: KnownLine): number {
  if (isNew) return 0;
  return isDue ? 2 : 1;
}

function lastShown({ shown }: StreetMemory, key: string): number {
  return shown[key] ?? -1;
}

const mostLookBacks = { 1: 1, 3: 3, 6: 5 } as const satisfies Record<Minutes, number>;

const returnsIn = { 1: 1, 3: 4, 6: 7 } as const satisfies Record<Minutes, number>;

const returnsWithoutNew = { 1: 1, 3: 8, 6: 8 } as const satisfies Record<Minutes, number>;

const returnsWithPractice = { 1: 1, 3: 2, 6: 4 } as const satisfies Record<Minutes, number>;

const whatToAsk = "What do you ask?";
