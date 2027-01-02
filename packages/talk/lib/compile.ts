import type { Voice } from "@streetthai/content";
import { chanceOfRight, leastTimeOf } from "./checks.ts";
import { startingSmall } from "./letters.ts";
import type { AnswerToChoose, Clip, KindOfAnswer, LineId, NearLine } from "./lines.ts";
import {
  isMet,
  placeOf,
  speakerOn,
  voiceOf,
  type PersonId,
  type Look,
  type Place,
  type Speaker,
} from "./people.ts";
import {
  closed,
  isLineOf,
  linesOf,
  type Belief,
  type DayAnswer,
  type DayQuestion,
  type Deed,
  type LengthsOf,
  type LineChoice,
  type LineOf,
  type AskedAgain,
  type Lines,
  type Meanings,
  type Mistaken,
  type MomentKind,
  type Plate,
  type Remember,
  type Says,
  type Served,
  type Turn,
  type Turns,
  type When,
  type WordOf,
  type You,
} from "./script.ts";
import { readOnce } from "./script-lines.ts";
import {
  clipKey,
  type Check,
  type LineUse,
  type Minutes,
  type Planned,
  type PlannedBelief,
  type PlannedDay,
  type PlannedLine,
  type PlannedOption,
  type PlannedPlace,
  type PlannedRemember,
  type PlannedServed,
  type PlannedVoice,
  type ServedLine,
  type StreetMemory,
  type ToldSentence,
} from "./visit.ts";
import type { TalkWorld } from "./world.ts";

export interface Workshop {
  readonly world: TalkWorld;
  readonly street: StreetMemory;
  readonly minutes: Minutes;
  readonly random: () => number;
  readonly metUpTo: number;
  readonly mayBeNew: ReadonlySet<LineId>;
  readonly wishes: ReadonlySet<LineId>;
  readonly course: readonly LineId[];
  readonly neededForTalks: readonly LineId[];
  readonly keepsQuiet: ReadonlySet<PersonId>;
  readonly leastTimes: Map<string, number>;
  /** What the Learner can have answered to each question that this visit comes back to. */
  readonly answersTo: Map<string, readonly LineId[]>;
  readonly hasRoomForNew: boolean;
  readonly newLines: number;
  readonly isBack: boolean;
  readonly repeatsNew: boolean;
  /** Only the lines of the plan are read. It leaves out everything else, and draws the same numbers from `random`. */
  readonly isTrial?: true;
}

export interface Setting {
  readonly grows: "anything" | "wanted" | "nothing";
  readonly only?: LineId;
  readonly isUnaided?: true;
  readonly why?: string;
  readonly isHeardFirst?: boolean;
  readonly asks?: string;
  readonly to?: PersonId;
  readonly isNeeded?: true;
  readonly means?: Meanings;
}

export function attempt<Made>(
  shop: Workshop,
  make: (shop: Workshop) => Made | undefined,
): Made | undefined {
  const leastTimes = new Map<string, number>();
  const made = make({ ...shop, leastTimes });
  if (made === undefined) return undefined;
  for (const [key, time] of leastTimes) shop.leastTimes.set(key, time);
  return made;
}

export function compile(
  shop: Workshop,
  turns: Turns,
  setting: Setting,
): readonly Planned[] | undefined {
  const planned: Planned[] = [];
  const partners = partnersIn(turns);
  for (const [index, turn] of turns.entries()) {
    const to = partners[index] ?? setting.to;
    const made = compileTurn(shop, turn, to === undefined ? setting : { ...setting, to });
    if (made === undefined) return undefined;
    planned.push(...made);
  }
  return planned;
}

export function ownLine(shop: Workshop, lines: Lines, only?: LineId): LineId | undefined {
  const { ownLines, voice } = shop.world;
  const own = linesOf(lines).map((line) => ownLines?.[line] ?? line);
  const inOrder = only !== undefined && own.includes(only) ? [only] : own;
  return inOrder.find((line) => isPlayable(shop, { line, voice }));
}

export function isPlayable({ world, leastTimes, isTrial }: Workshop, clip: Clip): boolean {
  const length = world.library.lengthOf(clip);
  if (length === undefined) return false;
  if (isTrial !== true) leastTimes.set(clipKey(clip), leastTimeOf(length));
  return true;
}

export interface Here {
  readonly place: Place;
  readonly who: PersonId;
}

export interface PlacedTurns {
  readonly place: Place;
  readonly turns: readonly Planned[];
  readonly moves?: "comes" | "goes";
}

export function believed(shop: Workshop, line: LineId, here?: Here): PlacedTurns | undefined {
  const found = beliefOf(shop, line, here);
  if (found === undefined) return undefined;
  const { belief, situation, truth } = found;
  const where = here !== undefined && situation === undefined ? here.place : placeOf(belief.who.id);
  const isOrder = line.startsWith(shop.world.scripts.sameOrder.orderIdPrefix);
  const check = checkOf(shop, line, { grows: "nothing", ...(!isOrder && { isUnaided: true }) });
  const use = { ...check, belief };
  return {
    place: where,
    turns: [
      place(where),
      ...[situation, truth].flatMap((one) => (one === undefined ? [] : [story(one)])),
      voiceOfBelief(belief),
      {
        is: "line",
        use,
        to: belief.who,
        ...(isOrder ? tellingWhatYouOrdered(belief.who) : toSetRight(belief.who)),
      },
    ],
  };
}

export function toSetRight({ pronoun }: Speaker): Headings {
  return {
    asks: `What do you tell ${pronoun}?`,
    asksNew: null,
    asksHelped: `Tell ${pronoun}:`,
  };
}

/** The Learner can't know which dish it was, so its English stands there. */
function tellingWhatYouOrdered({ pronoun }: Speaker): Headings {
  const asks = `Tell ${pronoun} what you ordered:`;
  return { asks, asksNew: null, asksHelped: asks };
}

export function voiceOfBelief({
  who,
  clip,
  isNear,
}: Pick<PlannedBelief, "who" | "clip" | "isNear">): PlannedVoice {
  return {
    is: "voice",
    who,
    ...clip,
    asked: null,
    instead: null,
    isAgain: false,
    english: isNear ? "closed" : "when-new",
    means: null,
  };
}

/** The line of somebody who chose it in the library: nobody in the street has a question for it. */
export function chosenByLearner(shop: Workshop, line: LineId): readonly Planned[] {
  return [story(shop.world.scripts.chosenLine), saidAlone(shop, line, { grows: "wanted" })];
}

/** To nobody, so the page only asks for the line. */
function saidAlone(shop: Workshop, line: LineId, setting: Setting): PlannedLine {
  const asks = "Say it:";
  const asksNew = "Listen first, then say it:";
  return { ...spoken(shop, line, setting), asks, asksNew, asksHelped: asks };
}

export function compileDayQuestion(
  shop: Workshop,
  question: DayQuestion,
  before: Setting,
  notThisTime?: Turns,
): readonly Planned[] | undefined {
  const to = question.asks.flatMap(whoSpeaks).at(-1);
  const setting: Setting = to === undefined ? before : { ...before, to };
  const ofAnswers: Setting = shop.minutes === 1 ? { ...setting, grows: "nothing" } : setting;
  const asks = compile(shop, question.asks, setting);
  const after = compile(shop, question.after, setting);
  const wayOn = notThisTime && compile(shop, notThisTime, setting);
  if (asks === undefined || after === undefined) return undefined;
  if (notThisTime !== undefined && wayOn === undefined) return undefined;
  const pictures =
    question.list === undefined
      ? []
      : shop.world.library
          .answersIn(question.list)
          .filter(({ line }) => !isNoPlace(shop, line))
          .map((answer) => pictureOf(shop, answer, ofAnswers));
  const sentences = Object.entries(question.answers).flatMap(([id, answer]) => {
    const option = attempt(shop, (tried) => sentenceOf(tried, id, answer, ofAnswers));
    return option === undefined ? [] : [option];
  });
  if (pictures.length === 0 && sentences.length < 2) return undefined;
  const day: PlannedDay = {
    is: "day",
    id: question.id,
    pictures,
    sentences,
    after,
    notThisTime: wayOn ?? null,
    quiet: question.quiet ?? null,
    isPrivate: question.isPrivate ?? false,
  };
  return [{ is: "mark", key: `question:${question.id}` }, ...asks, day];
}

export function story(text: string, more: Partial<ToldSentence> = {}): Planned {
  return { is: "story", sentence: { is: "sentence", text, isNote: false, ...more } };
}

export function place(where: Place, look: Look | null = null): PlannedPlace {
  return { is: "place", place: where, look };
}

export function turnsFor<One>(
  { hasRoomForNew, minutes }: Workshop,
  turn: LengthsOf<One>,
): readonly One[] {
  if (minutes === 1) return turn.short;
  if (!hasRoomForNew) return turn.withoutNew ?? turn.short;
  return minutes === 6 ? (turn.longest ?? turn.long) : turn.long;
}

export function optionOf(
  id: string,
  { words, name, line, means, hear, kinds = [], after = [] }: OptionScript,
): PlannedOption {
  return {
    id,
    words: words ?? null,
    name: name ?? null,
    line: line ?? null,
    means: means ?? null,
    hear: hear ?? null,
    kinds,
    after,
  };
}

export function spoken(shop: Workshop, line: LineId, setting: Setting): PlannedLine {
  const use = useOf(shop, line, setting);
  if (shop.isTrial === true) return { is: "line", use, to: null, ...noHeadings };
  const to = partner(shop, setting);
  return { is: "line", use, to, ...headingsOf(shop, line, setting) };
}

export function wrongBelief(
  shop: Workshop,
  said: Pick<PlannedBelief, "who" | "clip">,
): PlannedBelief {
  const softNo = { line: shop.world.scripts.softNo, voice: shop.world.voice };
  return {
    ...said,
    believes: "",
    isNear: false,
    isRight: false,
    word: null,
    softNo: isPlayable(shop, softNo) ? softNo : null,
    spoke: null,
    nodded: null,
    afterNod: null,
    tellsAfterAll: false,
  };
}

export function servedTurns({ isRight, spoke }: PlannedBelief): readonly Planned[] {
  if (isRight || spoke === null) return [];
  const { tells, go } = spoke;
  return [
    ...tells.map((parts) => ({ is: "words", parts, isLarge: false }) as const),
    { is: "go", words: go },
  ];
}

export function isPlace(turn: Turn): boolean {
  return typeof turn === "object" && turn.type === "at";
}

export function whoSpeaks(turn: Turn): readonly PersonId[] {
  if (typeof turn === "string") return [];
  switch (turn.type) {
    case "says":
    case "plate":
      return [turn.who];
    case "deed":
    case "mistaken":
      return [turn.hears.who];
    case "day-question":
      return turn.asks.flatMap(whoSpeaks);
    case "first-of":
      return turn.ways[0].flatMap(whoSpeaks);
    case "asked-again":
      return turn.of.asks.flatMap(whoSpeaks);
    case "if-said":
      return turn.said.flatMap(whoSpeaks);
    case "when":
      return turn.ways["unknown"]?.flatMap(whoSpeaks) ?? [];
    default:
      return [];
  }
}

type Headings = Pick<PlannedLine, "asks" | "asksNew" | "asksHelped">;

const noHeadings: Headings = { asks: null, asksNew: null, asksHelped: null };

function headingsOf(shop: Workshop, line: LineId, setting: Setting): Headings {
  const { asks, isHeardFirst = false, isUnaided = false } = setting;
  const to = partner(shop, setting);
  const verb = shop.world.library.isQuestion(line) ? "ask" : "tell";
  const firstWord = verb === "ask" ? "Ask" : "Tell";
  const usual = to === null ? null : `${firstWord} ${to.pronoun}:`;
  const withLine = asks?.endsWith(":") ? asks : usual;
  const question = to === null ? null : `What do you ${verb} ${to.pronoun}?`;
  const order = withLine?.startsWith(firstWord) ? withLine : usual;
  const heardFirst = order && `Listen first, then ${startingSmall(order)}`;
  return {
    asks: asks ?? (isUnaided ? question : withLine),
    asksNew: (isHeardFirst ? asks : undefined) ?? heardFirst,
    asksHelped: withLine,
  };
}

function useOf(shop: Workshop, line: LineId, setting: Setting): LineUse {
  const today = shop.street.today;
  const hasGrown = today.day === shop.world.day && today.lines.some((one) => one.line === line);
  const means = setting.means?.[line] ?? null;
  if (!shop.world.memory.knownLine(line).isNew || hasGrown) {
    return setting.isHeardFirst === true || isAskedAfterBreak(shop, line)
      ? { use: "say-after", line, asked: null, counts: true, means }
      : checkOf(shop, line, setting);
  }
  const isNeeded = shop.minutes > 1 && (setting.isUnaided === true || setting.isNeeded === true);
  if (!isNeeded && !growsIn(shop, line, setting)) {
    return { use: "say-after", line, asked: null, counts: false, means };
  }
  return {
    use: "grow",
    line,
    isNeeded,
    again: shop.repeatsNew ? secondTime(shop, line) : [],
    check: checkOf(shop, line, setting),
  };
}

function isAskedAfterBreak({ isBack, world }: Workshop, line: LineId): boolean {
  return isBack && world.library.isQuestion(line);
}

function growsIn({ mayBeNew }: Workshop, line: LineId, { grows }: Setting): boolean {
  return grows === "anything" || (grows === "wanted" && mayBeNew.has(line));
}

function secondTime(shop: Workshop, line: LineId): readonly Planned[] {
  if (shop.isTrial === true) {
    chooseBelief(shop, line);
    return [];
  }
  const known = { ...shop, mayBeNew: new Set<LineId>() };
  return (
    believed(known, line)?.turns ?? [
      story("Now the new line once more."),
      saidAlone(known, line, { grows: "nothing" }),
    ]
  );
}

function compileTurn(shop: Workshop, turn: Turn, setting: Setting): readonly Planned[] | undefined {
  if (typeof turn === "string") return [story(turn)];
  switch (turn.type) {
    case "told":
      return [{ is: "words", parts: turn.parts, isLarge: false }];
    case "large":
      return typeof turn.text === "string"
        ? [story(turn.text, { isLarge: true })]
        : [{ is: "words", parts: turn.text.parts, isLarge: true }];
    case "brief": {
      const brief = partsOf(turn.brief);
      return [
        shop.minutes === 1
          ? { is: "words", parts: brief, isLarge: false }
          : { is: "words", parts: partsOf(turn.text), isLarge: false, brief },
      ];
    }
    case "note":
      return [story(turn.text, { isNote: true })];
    case "quote": {
      const said = voiceIn(shop, turn.hears);
      return [story(turn.text, said && { clip: { line: said.line, voice: said.voice } })];
    }
    case "at":
      return [place(turn.place, { things: turn.things, isEvening: turn.isEvening })];
    case "remember":
      return [remembering(turn)];
    case "closing":
      return [{ is: "closing", text: turn.text }];
    case "if-said": {
      const line = ownLine(shop, turn.lines);
      const isSaid = line !== undefined && !shop.world.memory.knownLine(line).isNew;
      return compile(shop, isSaid ? turn.said : turn.never, setting);
    }
    case "asked-again":
      return compileAskedAgain(shop, turn, setting);
    case "extra":
      return shop.minutes === 1 && turn.isInEveryLength !== true
        ? []
        : (attempt(shop, (tried) => compile(tried, turn.turns, setting)) ?? []);
    case "says": {
      const voice = voiceIn(shop, turn);
      if (voice !== undefined) return [voice];
      return turn.instead === undefined ? undefined : [story(turn.instead)];
    }
    case "you": {
      if (isLineOf(turn.lines)) return wordsOfTheirs(shop, turn.lines, settingOf(turn, setting));
      const line = ownLine(shop, turn.lines, setting.only);
      if (line === undefined) return undefined;
      return [spoken(shop, line, settingOf(turn, setting))];
    }
    case "teach": {
      const line = ownLine(shop, turn.lines);
      if (line === undefined) return undefined;
      const use = useOf(shop, line, setting);
      return use.use === "grow"
        ? [{ is: "exchange", line, needs: "new-place", turns: [spoken(shop, line, setting)] }]
        : [];
    }
    case "choice": {
      const options = Object.entries(turn.options).map(([id, words]) => optionOf(id, { words }));
      return [{ is: "choice", id: turn.id, asks: turn.asks, options }];
    }
    case "go":
      return [{ is: "go", words: [turn.words] }];
    case "lengths":
      return compile(shop, turnsFor(shop, turn), setting);
    case "first-of":
      for (const way of turn.ways) {
        const made = attempt(shop, (tried) => compile(tried, way, setting));
        if (made !== undefined) return made;
      }
      return undefined;
    case "deed":
      return compileDeed(shop, turn, setting);
    case "mistaken":
      return compileMistaken(shop, turn, setting);
    case "plate":
      return compilePlate(shop, turn);
    case "line-choice":
      return compileLineChoice(shop, turn, setting);
    case "day-question":
      return compileDayQuestion(shop, turn, setting);
    case "when":
      return compileWhen(shop, turn, setting);
  }
}

function settingOf(
  { isUnaided, why, asks, isHeardFirst, isNeeded, means }: You,
  setting: Setting,
): Setting {
  return {
    ...setting,
    ...(isNeeded && { isNeeded }),
    ...(means !== undefined && { means }),
    ...(asks !== undefined && { asks }),
    ...(isUnaided && { isUnaided }),
    ...(why !== undefined && { why }),
    ...(isHeardFirst && { isHeardFirst }),
  };
}

function compileDeed(shop: Workshop, turn: Deed, setting: Setting): readonly Planned[] | undefined {
  const { hears, situation, asks, fits, other, otherwise } = turn;
  const voice = compileTurn(shop, closed(hears), setting);
  const after = compile(shop, otherwise, setting);
  if (voice === undefined || after === undefined) return undefined;
  const heard = voice.find((one) => one.is === "voice");
  const isKnown = heard !== undefined && !shop.world.memory.knownLine(heard.line).isNew;
  const misheard: readonly Planned[] = isKnown ? [{ is: "misheard", line: heard.line }] : [];
  return [
    ...voice,
    ...(situation === undefined ? [] : [story(situation)]),
    {
      is: "choice",
      id: null,
      asks,
      options: [
        optionOf("fits", { words: fits }),
        optionOf("other", { words: other, after: [...misheard, ...after] }),
      ],
    },
  ];
}

function compileMistaken(
  shop: Workshop,
  turn: Mistaken,
  setting: Setting,
): readonly Planned[] | undefined {
  const { hears, believes, situation, answer, nodded, instead, near, tellsAfterAll } = turn;
  const wrong = voiceIn(shop, hears);
  const to = turn.to ?? hears.who;
  const said = compileTurn(shop, answer, { ...setting, to })?.[0];
  const afterNod = compile(shop, nodded, setting);
  if (wrong === undefined) return compile(shop, instead, { ...setting, to });
  const right = near && voiceIn(shop, { ...hears, lines: near.right });
  if (near !== undefined) isPlayable(shop, { line: wrong.line, voice: shop.world.voice });
  const whenRight = near && compile(shop, near.whenRight, setting);
  if (said?.is !== "line" || afterNod === undefined) return undefined;
  const isRight = right !== undefined && whenRight !== undefined && shop.random() < chanceOfRight;
  const voice: PlannedVoice = isRight ? right : wrong;
  const usual = wrongBelief(shop, {
    who: voice.who,
    clip: { line: voice.line, voice: voice.voice },
  });
  const belief: PlannedBelief = {
    ...usual,
    believes,
    isRight,
    isNear: near !== undefined,
    softNo: near === undefined ? usual.softNo : null,
    spoke: near === undefined ? null : servedAs(near.spoke),
    afterNod: isRight ? null : afterNod,
    tellsAfterAll: tellsAfterAll ?? false,
  };
  return [
    near === undefined ? voice : { ...voice, english: "closed" },
    ...situation.map((text) => story(text)),
    { ...said, use: believing(said.use, belief) },
    ...(said.use.use === "say-after" ? servedTurns(belief) : []),
    ...(isRight ? (whenRight ?? []) : []),
  ];
}

function compileAskedAgain(
  shop: Workshop,
  { of, why }: AskedAgain,
  setting: Setting,
): readonly Planned[] | undefined {
  const lines = Object.entries(of.answers).flatMap(([id, { say }]) => {
    const line = say && ownLine(shop, say);
    return line === undefined ? [] : [{ id, line }];
  });
  const last = shop.street.answers[of.id]?.line;
  const line = (lines.find((one) => one.line === last) ?? lines[0])?.line;
  if (line === undefined) return undefined;
  const turn = spoken(shop, line, {
    ...setting,
    isUnaided: true,
    ...(why !== undefined && { why }),
  });
  if (turn.use.use !== "check" || lines.length < 2) return [turn];
  return [{ ...turn, use: { ...turn.use, either: { question: of.id, lines } } }];
}

function remembering({ choice, option }: Remember): PlannedRemember {
  return { is: "remember", choice, option };
}

function believing(use: LineUse, belief: PlannedBelief): LineUse {
  switch (use.use) {
    case "check":
      return { ...use, belief };
    case "grow":
      return { ...use, check: { ...use.check, belief } };
    case "say-after":
      return use;
  }
}

function compilePlate(shop: Workshop, turn: Plate): readonly Planned[] {
  const { world, random, metUpTo } = shop;
  const voice = voiceOf(turn.who);
  const { orderIdPrefix } = world.scripts.sameOrder;
  const isRight = random() < chanceOfRight;
  const dishes = turn.of.list === undefined ? [] : world.library.answersIn(turn.of.list);
  const own = dishes.flatMap(({ line, kinds = [] }) => [line, ...kinds.map((kind) => kind.line)]);
  const served = [...new Set(own)].flatMap((line): readonly [LineId, ServedLine][] => {
    if (line?.startsWith(orderIdPrefix) !== true || !isPlayable(shop, { line, voice })) return [];
    const [other] = nearOrders(shop, line, [voice]);
    const { steps } = world.memory.knownLine(line);
    return other === undefined ? [] : [[line, { ...other, steps }]];
  });
  return [
    {
      is: "plate",
      asked: turn.of.id,
      who: speakerOn(turn.who, metUpTo),
      voice,
      isRight,
      served: Object.fromEntries(served),
      situation: turn.situation,
      believes: turn.believes,
      spoke: servedAs(turn.spoke),
      nodded: servedAs(turn.nodded),
      remembers: turn.remembers === undefined ? null : remembering(turn.remembers),
    },
  ];
}

function servedAs({ tells, go }: Served): PlannedServed {
  const all = typeof tells === "object" && !("type" in tells) ? tells : [tells];
  return { tells: all.map(partsOf), go: partsOf(go) };
}

function partsOf(words: Served["go"]): readonly (string | WordOf)[] {
  return typeof words === "string" ? [words] : words.parts;
}

interface OptionScript {
  readonly words?: string | undefined;
  readonly name?: string | undefined;
  readonly line?: LineId | undefined;
  readonly means?: string | undefined;
  readonly hear?: Clip | undefined;
  readonly kinds?: readonly PlannedOption[];
  readonly after?: readonly Planned[];
}

function compileLineChoice(shop: Workshop, turn: LineChoice, setting: Setting) {
  const all = Object.entries(turn.options).flatMap(([id, lines]) => {
    const line = ownLine(shop, lines);
    return line === undefined ? [] : [{ id, line }];
  });
  const known = all.filter(({ line }) => !shop.world.memory.knownLine(line).isNew);
  const offered = known.length > 0 ? known : all;
  const options = (turn.offers === "known" ? offered.slice(0, mostKnownLines) : all).flatMap(
    ({ id, line }) => {
      const before = compile(shop, turn.before?.[id] ?? [], setting);
      if (before === undefined) return [];
      return [optionOf(id, { line, after: [...before, spoken(shop, line, setting)] })];
    },
  );
  const isWhole = turn.offers !== "every" || all.length === Object.keys(turn.options).length;
  if (options.length === 0 || !isWhole) return undefined;
  return [{ is: "choice", id: turn.id, asks: turn.asks, options } as const];
}

function compileWhen(shop: Workshop, turn: When, setting: Setting): readonly Planned[] | undefined {
  const way = (turns: Turns) => attempt(shop, (tried) => compile(tried, turns, setting));
  const unknown = way(turn.ways["unknown"] ?? []);
  if (unknown === undefined) return undefined;
  const ways = Object.fromEntries(
    Object.entries(turn.ways).map(([id, turns]) => [id, way(turns) ?? unknown]),
  );
  return [{ is: "ways", choice: turn.choice, ways }];
}

function wordsOfTheirs(
  shop: Workshop,
  own: LineOf,
  setting: Setting,
): readonly Planned[] | undefined {
  const { voice } = shop.world;
  if (!isPlayable(shop, { line: own.or, voice })) return undefined;
  const answers = answersTo(shop, own);
  for (const line of answers) isPlayable(shop, { line, voice });
  const asked = own.of.id;
  shop.answersTo.set(asked, answers);
  const use: LineUse =
    setting.isUnaided === true
      ? { ...checkOf(shop, own.or, setting), asked }
      : { use: "say-after", line: own.or, asked, counts: false, means: null };
  return [
    {
      is: "line",
      use,
      to: partner(shop, setting),
      ...headingsOf(shop, own.or, { ...setting, isHeardFirst: true }),
    },
  ];
}

function voiceIn(shop: Workshop, says: Says): PlannedVoice | undefined {
  const { who, lines, instead, isAgain, english, means, seenAs, isToFamily } = says;
  const speaker = speakerOn(who, shop.metUpTo);
  const voice = voiceOf(who);
  const isOwn = isLineOf(lines);
  const line = linesOf(isOwn ? lines.or : lines).find((one) =>
    isPlayable(shop, { line: one, voice }),
  );
  if (line === undefined) return undefined;
  if (isOwn) for (const one of answersTo(shop, lines)) isPlayable(shop, { line: one, voice });
  return {
    is: "voice",
    who: seenAs === undefined ? speaker : { id: who, pronoun: speaker.pronoun, ...seenAs },
    voice,
    line,
    asked: isOwn ? lines.of.id : null,
    instead: isOwn ? (instead ?? null) : null,
    isAgain: isAgain ?? false,
    english: english ?? (shop.world.memory.knownLine(line).isNew ? "when-new" : "closed"),
    means: means?.[line] ?? null,
    ...(isToFamily && { isToFamily }),
  };
}

function answersTo({ world }: Workshop, { of }: LineOf): readonly LineId[] {
  if (of.type === "line-choice") return Object.values(of.options).flatMap(linesOf);
  const pictures = of.list === undefined ? [] : world.library.answersIn(of.list);
  return [
    ...pictures.flatMap(({ line, kinds = [] }) =>
      [line, ...kinds.map((kind) => kind.line)].flatMap((one) => one ?? []),
    ),
    ...Object.values(of.answers).flatMap(({ say }) => (say === undefined ? [] : linesOf(say))),
  ];
}

function isNoPlace({ world }: Workshop, line: LineId | undefined): boolean {
  return line !== undefined && world.scripts.tellsNoPlace.includes(line);
}

function partner({ metUpTo }: Workshop, { to }: Setting): Speaker | null {
  return to === undefined ? null : speakerOn(to, metUpTo);
}

function pictureOf(shop: Workshop, answer: AnswerToChoose, setting: Setting): PlannedOption {
  const all = shop.minutes === 1 ? [] : (answer.kinds ?? []);
  const kinds = all.filter(({ line }) => !isNoPlace(shop, line));
  return {
    ...oneOf(shop, answer, setting),
    kinds: kinds.map((kind) => ({ ...oneOf(shop, kind, setting), name: kind.name })),
  };
}

function oneOf(
  shop: Workshop,
  { id, words, line, means }: AnswerToChoose | KindOfAnswer,
  setting: Setting,
): PlannedOption {
  const clip = line === undefined ? undefined : { line, voice: shop.world.voice };
  const isSpoken = clip !== undefined && isPlayable(shop, clip);
  const after: readonly Planned[] = isSpoken
    ? [spoken(shop, clip.line, { ...setting, ...(means && { means: { [clip.line]: means } }) })]
    : words === undefined
      ? []
      : [{ is: "own-word", words }];
  return optionOf(id, { words, line, means, after });
}

function sentenceOf(
  shop: Workshop,
  id: string,
  answer: DayAnswer,
  setting: Setting,
): PlannedOption | undefined {
  const { words, hear, say } = answer;
  const line = say === undefined ? undefined : ownLine(shop, say);
  const voice = hear && voiceIn(shop, hear);
  const after = compile(shop, answer.after, setting);
  if ((words === undefined && line === undefined) || after === undefined) return undefined;
  return optionOf(id, {
    words,
    line,
    hear: voice && { line: voice.line, voice: voice.voice },
    after: [...(line === undefined ? [] : [spoken(shop, line, setting)]), ...after],
  });
}

function checkOf(shop: Workshop, line: LineId, setting: Setting): Check {
  const { isUnaided, why, means } = setting;
  const { memory, voice } = shop.world;
  isPlayable(shop, { line, voice });
  return {
    use: "check",
    line,
    asked: null,
    steps: memory.knownLine(line).steps,
    showsMeaning: isUnaided !== true,
    why: why ?? null,
    belief: null,
    means: means?.[line] ?? null,
    either: null,
  };
}

interface Found {
  readonly belief: PlannedBelief;
  readonly situation: string | undefined;
  readonly truth: string | undefined;
}

interface Chosen {
  readonly one: FoundBelief;
  readonly who: PersonId;
  /** What they say when they have it right. Missing when this time they don't. */
  readonly right: Clip | undefined;
}

/** All that chance decides about what somebody believes. */
function chooseBelief(shop: Workshop, line: LineId, only?: Here): Chosen | undefined {
  const { world, random, metUpTo } = shop;
  const all: readonly FoundBelief[] = [
    ...(world.scripts.beliefs[line] ?? []),
    ...ordersLike(shop, line),
  ];
  for (const one of all) {
    const speaking = one.who.filter(
      (who) =>
        (only === undefined || who === only.who) &&
        fitsMoment(one, world.scripts.kindOfMoment[only?.place ?? placeOf(who)]) &&
        !shop.keepsQuiet.has(who) &&
        isMet(who, metUpTo) &&
        isPlayable(shop, { line: one.line, voice: voiceOf(who) }),
    );
    const who = speaking[Math.floor(random() * speaking.length)];
    if (who === undefined) continue;
    const right = one.near && { line: one.near.right, voice: voiceOf(who) };
    const canBeRight = right !== undefined && isPlayable(shop, right);
    return { one, who, right: canBeRight && random() < chanceOfRight ? right : undefined };
  }
  return undefined;
}

function beliefOf(shop: Workshop, line: LineId, only?: Here): Found | undefined {
  const chosen = chooseBelief(shop, line, only);
  if (chosen === undefined) return undefined;
  const { one, who, right } = chosen;
  const isRight = right !== undefined;
  const clip = right ?? { line: one.line, voice: voiceOf(who) };
  const wrong = wrongBelief(shop, { who: speakerOn(who, shop.metUpTo), clip });
  const belief: PlannedBelief = {
    ...wrong,
    believes: one.believes,
    isNear: one.near !== undefined,
    isRight,
    word: isRight ? null : (one.word ?? null),
    softNo: isRight ? null : wrong.softNo,
  };
  return { belief, situation: one.situation, truth: isRight ? undefined : one.truth };
}

function fitsMoment({ fits }: Belief, moment: MomentKind): boolean {
  return fits === undefined || fits.includes(moment);
}

interface FoundBelief extends Belief {
  readonly word?: string | undefined;
}

function ordersLike(shop: Workshop, line: LineId): readonly FoundBelief[] {
  const { orderIdPrefix, ...same } = shop.world.scripts.sameOrder;
  if (!line.startsWith(orderIdPrefix)) return [];
  const near = nearOrders(shop, line, same.who.map(voiceOf));
  const other = near[Math.floor(shop.random() * near.length)];
  if (other === undefined) return [];
  return [{ ...same, ...other, near: { right: line } }];
}

function nearOrders(shop: Workshop, line: LineId, voices: readonly Voice[]): readonly NearLine[] {
  const { world } = shop;
  const near = world.library
    .near({ line, voice: world.voice })
    .filter(
      (one) => one.line !== line && one.line.startsWith(world.scripts.sameOrder.orderIdPrefix),
    )
    .slice(0, mostNearOrders);
  for (const one of near) isPlayable(shop, { line: one.line, voice: world.voice });
  return near.filter((one) => voices.every((voice) => isPlayable(shop, { line: one.line, voice })));
}

const partnersIn = readOnce((turns: Turns) => turns.map((_, index) => partnerAt(turns, index)));

function partnerAt(turns: Turns, index: number): PersonId | undefined {
  const from = turns.slice(0, index).findLastIndex(isPlace) + 1;
  const end = turns.findIndex((turn, at) => at > index && isPlace(turn));
  return (
    turns.slice(from, index).flatMap(whoSpeaks).at(-1) ??
    turns.slice(index + 1, end === -1 ? undefined : end).flatMap(whoSpeaks)[0]
  );
}

const mostKnownLines = 3;

const mostNearOrders = 3;
