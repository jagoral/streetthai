import type { Voice } from "@streetthai/content";
import { chanceOfRight, leastTimeOf } from "./checks.ts";
import type { AnswerToChoose, Clip, KindOfAnswer, LineId, NearLine } from "./lines.ts";
import {
  isMet,
  placeOf,
  speakerOn,
  voiceOf,
  type PersonId,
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
  type Lines,
  type Mistaken,
  type Plate,
  type Says,
  type Served,
  type Turn,
  type Turns,
  type When,
  type WordOf,
  type You,
} from "./script.ts";
import {
  clipKey,
  type Check,
  type LineUse,
  type Minutes,
  type Planned,
  type PlannedBelief,
  type PlannedDay,
  type PlannedOption,
  type PlannedServed,
  type PlannedVoice,
  type ServedLine,
  type StreetMemory,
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
  readonly keepsQuiet: ReadonlySet<PersonId>;
  readonly leastTimes: Map<string, number>;
  readonly hasRoomForNew: boolean;
  readonly isBack: boolean;
  readonly repeatsNew: boolean;
}

export interface Setting {
  readonly grows: "anything" | "short" | "wanted" | "nothing";
  readonly only?: LineId;
  readonly isUnaided?: true;
  readonly why?: string;
  readonly isHeardFirst?: boolean;
  readonly asks?: string;
  readonly to?: PersonId;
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
  for (const [index, turn] of turns.entries()) {
    const to = partnerAt(turns, index) ?? setting.to;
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

export function isPlayable({ world, leastTimes }: Workshop, clip: Clip): boolean {
  const length = world.library.lengthOf(clip);
  if (length === undefined) return false;
  leastTimes.set(clipKey(clip), leastTimeOf(length));
  return true;
}

export interface Here {
  readonly place: Place;
  readonly who: PersonId;
}

export interface PlacedTurns {
  readonly place: Place;
  readonly turns: readonly Planned[];
}

export function believed(shop: Workshop, line: LineId, here?: Here): PlacedTurns | undefined {
  const found = beliefOf(shop, line, here?.who);
  if (found === undefined) return undefined;
  const { belief, situation } = found;
  const where = here !== undefined && situation === undefined ? here.place : placeOf(belief.who.id);
  const use = { ...checkOf(shop, line, { grows: "nothing", isUnaided: true }), belief };
  return {
    place: where,
    turns: [
      place(where),
      ...(situation === undefined ? [] : [story(situation)]),
      voiceOfBelief(belief),
      { is: "line", use, to: belief.who, asks: null },
    ],
  };
}

export function voiceOfBelief({
  who,
  clip,
  isNear,
}: Pick<PlannedBelief, "who" | "clip" | "isNear">): PlannedVoice {
  const english = isNear ? "closed" : "when-new";
  return { is: "voice", who, ...clip, asked: null, instead: null, isAgain: false, english };
}

export function afterLeadIn(shop: Workshop, line: LineId, index = 0): PlacedTurns {
  const [first, ...others] = shop.world.scripts.leadIns;
  const met = [first, ...others.filter(({ to }) => isMet(to, shop.metUpTo))];
  const { place: where, to, words } = met[(shop.street.visits + index) % met.length] ?? first;
  const setting: Setting = { grows: "wanted", to };
  return { place: where, turns: [place(where), story(words), spoken(shop, line, setting)] };
}

export function compileDayQuestion(
  shop: Workshop,
  question: DayQuestion,
  before: Setting,
  notThisTime?: Turns,
): readonly Planned[] | undefined {
  const to = question.asks.flatMap(whoSpeaks).at(-1);
  const setting: Setting = to === undefined ? before : { ...before, to };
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
          .map((answer) => pictureOf(shop, answer, setting));
  const sentences = Object.entries(question.answers).flatMap(([id, answer]) => {
    const option = attempt(shop, (tried) => sentenceOf(tried, id, answer, setting));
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
  };
  return [{ is: "mark", key: `question:${question.id}` }, ...asks, day];
}

export function story(text: string, isNote = false): Planned {
  return { is: "story", text, isNote };
}

export function place(where: Place): Planned {
  return { is: "place", place: where };
}

export function turnsFor<One>(
  { hasRoomForNew, minutes }: Workshop,
  turn: LengthsOf<One>,
): readonly One[] {
  if (minutes === 1 || !hasRoomForNew) return turn.short;
  return minutes === 6 ? (turn.longest ?? turn.long) : turn.long;
}

export function optionOf(
  id: string,
  { words, name, line, hear, kinds = [], after = [] }: OptionScript,
): PlannedOption {
  return {
    id,
    words: words ?? null,
    name: name ?? null,
    line: line ?? null,
    hear: hear ?? null,
    kinds,
    after,
  };
}

export function spoken(shop: Workshop, line: LineId, setting: Setting): Planned {
  const use = useOf(shop, line, setting);
  const to = partner(shop, setting);
  const isHeardFirst = use.use === "say-after" && use.counts && setting.isHeardFirst !== true;
  const asks = isHeardFirst && to !== null ? `Listen first, then ask ${to.pronoun}:` : setting.asks;
  return { is: "line", use, to, asks: asks ?? null };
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
  };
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
    default:
      return [];
  }
}

function useOf(shop: Workshop, line: LineId, setting: Setting): LineUse {
  const today = shop.street.today;
  const hasGrown = today.day === shop.world.day && today.lines.some((one) => one.line === line);
  if (!shop.world.memory.knownLine(line).isNew || hasGrown) {
    return setting.isHeardFirst === true || isAskedAfterBreak(shop, line)
      ? { use: "say-after", line, asked: null, counts: true }
      : checkOf(shop, line, setting);
  }
  const isNeeded = setting.isUnaided === true;
  if (!isNeeded && !growsIn(shop, line, setting)) {
    return { use: "say-after", line, asked: null, counts: false };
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

function growsIn({ mayBeNew, world }: Workshop, line: LineId, { grows }: Setting): boolean {
  switch (grows) {
    case "anything":
      return true;
    case "wanted":
      return mayBeNew.has(line);
    case "short": {
      const length = world.library.lengthOf({ line, voice: world.voice });
      return length !== undefined && length.syllables <= mostSyllablesOfShortLine;
    }
    case "nothing":
      return false;
  }
}

function secondTime(shop: Workshop, line: LineId): readonly Planned[] {
  const known = { ...shop, mayBeNew: new Set<LineId>() };
  return (believed(known, line) ?? afterLeadIn(known, line)).turns;
}

function compileTurn(shop: Workshop, turn: Turn, setting: Setting): readonly Planned[] | undefined {
  if (typeof turn === "string") return [story(turn)];
  switch (turn.type) {
    case "told":
      return [{ is: "words", parts: turn.parts }];
    case "note":
      return [story(turn.text, true)];
    case "at":
      return [{ is: "place", place: turn.place }];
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
      return [{ is: "go", words: turn.words }];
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

function settingOf({ isUnaided, why, asks, isHeardFirst }: You, setting: Setting): Setting {
  return {
    ...setting,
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
  { hears, believes, situation, answer, nodded, instead }: Mistaken,
  setting: Setting,
): readonly Planned[] | undefined {
  const voice = voiceIn(shop, hears);
  const turn = compileTurn(shop, answer, { ...setting, to: hears.who })?.[0];
  const afterNod = compile(shop, nodded, setting);
  if (voice === undefined) return compile(shop, instead, setting);
  if (turn?.is !== "line" || afterNod === undefined) return undefined;
  const belief: PlannedBelief = {
    ...wrongBelief(shop, { who: voice.who, clip: { line: voice.line, voice: voice.voice } }),
    believes,
    afterNod,
  };
  return [
    voice,
    ...situation.map((text) => story(text)),
    { ...turn, use: believing(turn.use, belief) },
  ];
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
    },
  ];
}

function servedAs({ tells, go }: Served): PlannedServed {
  return { tells: partsOf(tells), go: partsOf(go) };
}

function partsOf(words: Served["go"]): readonly (string | WordOf)[] {
  return typeof words === "string" ? [words] : words.parts;
}

interface OptionScript {
  readonly words?: string | undefined;
  readonly name?: string | undefined;
  readonly line?: LineId | undefined;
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
  const options = (turn.offers === "all" ? all : offered.slice(0, mostKnownLines)).map(
    ({ id, line }) => optionOf(id, { line, after: [spoken(shop, line, setting)] }),
  );
  if (options.length === 0) return undefined;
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
  for (const line of answersTo(shop, own)) isPlayable(shop, { line, voice });
  const asked = own.of.id;
  const use: LineUse =
    setting.isUnaided === true
      ? { ...checkOf(shop, own.or, setting), asked }
      : { use: "say-after", line: own.or, asked, counts: false };
  return [{ is: "line", use, to: partner(shop, setting), asks: setting.asks ?? null }];
}

function voiceIn(shop: Workshop, says: Says): PlannedVoice | undefined {
  const { who, lines, instead, isAgain, english } = says;
  const voice = voiceOf(who);
  const isOwn = isLineOf(lines);
  const line = linesOf(isOwn ? lines.or : lines).find((one) =>
    isPlayable(shop, { line: one, voice }),
  );
  if (line === undefined) return undefined;
  if (isOwn) for (const one of answersTo(shop, lines)) isPlayable(shop, { line: one, voice });
  return {
    is: "voice",
    who: speakerOn(who, shop.metUpTo),
    voice,
    line,
    asked: isOwn ? lines.of.id : null,
    instead: isOwn ? (instead ?? null) : null,
    isAgain: isAgain ?? false,
    english: english ?? (shop.world.memory.knownLine(line).isNew ? "when-new" : "closed"),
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

function partner({ metUpTo }: Workshop, { to }: Setting): Speaker | null {
  return to === undefined ? null : speakerOn(to, metUpTo);
}

function pictureOf(shop: Workshop, answer: AnswerToChoose, setting: Setting): PlannedOption {
  const kinds = shop.minutes === 1 ? [] : (answer.kinds ?? []);
  return {
    ...oneOf(shop, answer, setting),
    kinds: kinds.map((kind) => ({ ...oneOf(shop, kind, setting), name: kind.name })),
  };
}

function oneOf(
  shop: Workshop,
  { id, words, line }: AnswerToChoose | KindOfAnswer,
  setting: Setting,
): PlannedOption {
  const clip = line === undefined ? undefined : { line, voice: shop.world.voice };
  const isSpoken = clip !== undefined && isPlayable(shop, clip);
  const after: readonly Planned[] = isSpoken
    ? [spoken(shop, clip.line, setting)]
    : words === undefined
      ? []
      : [{ is: "own-word", words }];
  return optionOf(id, { words, line, after });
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

function checkOf(shop: Workshop, line: LineId, { isUnaided, why }: Setting): Check {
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
  };
}

interface Found {
  readonly belief: PlannedBelief;
  readonly situation: string | undefined;
}

function beliefOf(shop: Workshop, line: LineId, only?: PersonId): Found | undefined {
  const { world, random, metUpTo } = shop;
  const all: readonly FoundBelief[] = [
    ...(world.scripts.beliefs[line] ?? []),
    ...ordersLike(shop, line),
  ];
  for (const one of all) {
    const speaking = one.who.filter(
      (who) =>
        (only === undefined || who === only) &&
        !shop.keepsQuiet.has(who) &&
        isMet(who, metUpTo) &&
        isPlayable(shop, { line: one.line, voice: voiceOf(who) }),
    );
    const who = speaking[Math.floor(random() * speaking.length)];
    if (who === undefined) continue;
    const speaker = { who: speakerOn(who, metUpTo), voice: voiceOf(who) };
    const right = one.near && { line: one.near.right, voice: speaker.voice };
    const canBeRight = right !== undefined && isPlayable(shop, right);
    const isRight = canBeRight && random() < chanceOfRight;
    const clip = isRight ? right : { line: one.line, voice: speaker.voice };
    const wrong = wrongBelief(shop, { who: speaker.who, clip });
    const belief: PlannedBelief = {
      ...wrong,
      believes: one.believes,
      isNear: one.near !== undefined,
      isRight,
      word: isRight ? null : (one.word ?? null),
      softNo: isRight ? null : wrong.softNo,
    };
    return { belief, situation: one.situation };
  }
  return undefined;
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
  return world.library
    .near({ line, voice: world.voice })
    .filter(
      (one) => one.line !== line && one.line.startsWith(world.scripts.sameOrder.orderIdPrefix),
    )
    .slice(0, mostNearOrders)
    .filter((one) => voices.every((voice) => isPlayable(shop, { line: one.line, voice })));
}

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

const mostSyllablesOfShortLine = 3;
