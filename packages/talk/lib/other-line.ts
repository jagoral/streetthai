import {
  fitNearlyAnywhere,
  linesAbout,
  smallTalk,
  topicsAt,
  type Topic,
} from "./data/line-topics.ts";
import { isPlayable, type Workshop } from "./compile.ts";
import type { LineId } from "./lines.ts";
import type { Place } from "./people.ts";
import { ownLinesOfScripts } from "./script-lines.ts";
import type { Check, LineUse, OtherLine, Part, Planned, PlannedLine, ServedLine } from "./visit.ts";

/**
 * Puts a second line beside each line that the Learner says from memory, for whoever doesn't speak: they choose between
 * the two. It is one that they know, and that never fits there.
 */
export function withOtherLines(shop: Workshop, parts: readonly Part[]): readonly Part[] {
  const choosing: Choosing = {
    shop,
    known: knownLines(shop),
    inVisit: new Set(parts.flatMap(({ turns }) => ownLinesPlanned(turns))),
    count: shop.street.visits,
  };
  let here: Heard = { place: "desk", line: undefined };
  return parts.map((part) => {
    const turns = throughTurns(choosing, part.turns, here);
    here = lastHeard(part.turns, here);
    return { ...part, turns };
  });
}

/** What a line is about. A reply such as `eaten-yet#2` belongs to its question where nothing else is known of it. */
export function topicsOf(line: LineId, orderIdPrefix: string): readonly Topic[] {
  if (line.startsWith(orderIdPrefix)) return ["food"];
  const own = topicsByLine.get(line);
  return own ?? topicsByLine.get(line.replace(/#\d+$/, "")) ?? [];
}

interface Choosing {
  readonly shop: Workshop;
  readonly known: readonly LineId[];
  readonly inVisit: ReadonlySet<LineId>;
  count: number;
}

interface Heard {
  readonly place: Place;
  readonly line: LineId | undefined;
}

function knownLines({ world }: Workshop): readonly LineId[] {
  return ownLinesOfScripts(world.scripts).filter(
    (line) =>
      (topicsByLine.has(line) || fitNearlyAnywhere.includes(line)) &&
      world.ownLines?.[line] === undefined &&
      !world.memory.knownLine(line).isNew &&
      world.library.lengthOf({ line, voice: world.voice }) !== undefined,
  );
}

function ownLinesPlanned(turns: readonly Planned[]): readonly LineId[] {
  return turns.flatMap((turn) => [
    ...(turn.is === "line" ? [turn.use.line] : []),
    ...branchesOf(turn).flatMap(ownLinesPlanned),
  ]);
}

function branchesOf(turn: Planned): readonly (readonly Planned[])[] {
  switch (turn.is) {
    case "exchange":
      return [turn.turns];
    case "ways":
      return Object.values(turn.ways);
    case "choice":
      return turn.options.map(({ after }) => after);
    case "day":
      return [
        ...[...turn.pictures, ...turn.sentences].flatMap(({ after, kinds }) => [
          after,
          ...kinds.map((kind) => kind.after),
        ]),
        turn.after,
        turn.notThisTime ?? [],
      ];
    default:
      return [];
  }
}

function throughTurns(
  choosing: Choosing,
  turns: readonly Planned[],
  before: Heard,
): readonly Planned[] {
  let here = before;
  return turns.map((turn) => {
    const next = throughTurn(choosing, turn, here);
    here = lastHeard([turn], here);
    return next;
  });
}

function lastHeard(turns: readonly Planned[], before: Heard): Heard {
  return turns.reduce<Heard>((here, turn) => {
    if (turn.is === "place") {
      return turn.place === here.place ? here : { place: turn.place, line: undefined };
    }
    if (turn.is === "voice") return { ...here, line: turn.line };
    return turn.is === "exchange" ? lastHeard(turn.turns, here) : here;
  }, before);
}

function throughTurn(choosing: Choosing, turn: Planned, here: Heard): Planned {
  const inside = (turns: readonly Planned[]) => throughTurns(choosing, turns, here);
  switch (turn.is) {
    case "line":
      return { ...turn, use: throughUse(choosing, turn, here) };
    case "plate":
      return { ...turn, served: servedWithOthers(choosing, turn.served) };
    case "exchange":
      return { ...turn, turns: inside(turn.turns) };
    case "ways":
      return {
        ...turn,
        ways: Object.fromEntries(
          Object.entries(turn.ways).map(([id, turns]) => [id, inside(turns)] as const),
        ),
      };
    case "choice":
      return {
        ...turn,
        options: turn.options.map((one) => ({ ...one, after: inside(one.after) })),
      };
    case "day": {
      const answered = (options: typeof turn.pictures): typeof turn.pictures =>
        options.map((one) => ({ ...one, after: inside(one.after), kinds: answered(one.kinds) }));
      return {
        ...turn,
        pictures: answered(turn.pictures),
        sentences: answered(turn.sentences),
        after: inside(turn.after),
        notThisTime: turn.notThisTime && inside(turn.notThisTime),
      };
    }
    default:
      return turn;
  }
}

function throughUse(choosing: Choosing, { use }: PlannedLine, here: Heard): LineUse {
  switch (use.use) {
    case "check":
      return withOther(choosing, use, here);
    case "grow":
      return {
        ...use,
        check: withOther(choosing, use.check, here),
        again: throughTurns(choosing, use.again, here),
      };
    case "say-after":
      return use;
  }
}

function withOther(choosing: Choosing, check: Check, here: Heard): Check {
  if (check.either !== null) return check;
  const { shop } = choosing;
  const heard = check.belief?.clip.line ?? here.line;
  const unfit =
    lineThatNeverFits(choosing, check, { ...here, line: heard }) ??
    (check.showsMeaning ? lineThatMeansElse(choosing, check) : undefined);
  const other = lineMixedUp(shop, check) ?? unfit;
  return other === undefined ? check : { ...check, other: placed(shop, other) };
}

function lineMixedUp(shop: Workshop, { belief, line }: Check): LineId | undefined {
  const { library, voice } = shop.world;
  if (belief === null || !belief.isNear || belief.isRight) return undefined;
  const { line: theirs } = belief.clip;
  const isSameKind = library.isQuestion(theirs) === library.isQuestion(line);
  return theirs !== line && isSameKind && isPlayable(shop, { line: theirs, voice })
    ? theirs
    : undefined;
}

function servedWithOthers(
  { shop }: Choosing,
  served: Readonly<Record<LineId, ServedLine>>,
): Readonly<Record<LineId, ServedLine>> {
  const { voice } = shop.world;
  return Object.fromEntries(
    Object.entries(served).map(([line, one]) => [
      line,
      isPlayable(shop, { line: one.line, voice }) ? { ...one, other: placed(shop, one.line) } : one,
    ]),
  );
}

function placed({ random }: Workshop, line: LineId): OtherLine {
  return { line, isFirst: random() < 0.5 };
}

function lineThatNeverFits(choosing: Choosing, { line }: Check, here: Heard): LineId | undefined {
  const { shop, known, inVisit } = choosing;
  const { library } = shop.world;
  const heard = here.line === undefined ? [] : topicsIn(shop, here.line);
  const isAsked = heard.length > 0 && here.line !== undefined && library.isQuestion(here.line);
  const open = [...topicsIn(shop, line), ...heard, ...(isAsked ? [] : topicsAt[here.place])];
  const unfit = known.filter(
    (one) =>
      !inVisit.has(one) &&
      !fitNearlyAnywhere.includes(one) &&
      isAboutNoneOf(shop, one, open) &&
      (isAsked || !library.isQuestion(one) || isAboutNoneOf(shop, one, smallTalk)),
  );
  return likeliest(choosing, line, unfit);
}

function lineThatMeansElse(choosing: Choosing, { line }: Check): LineId | undefined {
  const { shop, known } = choosing;
  const own = topicsIn(shop, line);
  const fitsAnywhere = fitNearlyAnywhere.includes(line);
  const others = known.filter(
    (one) => !(fitsAnywhere && fitNearlyAnywhere.includes(one)) && isAboutNoneOf(shop, one, own),
  );
  return likeliest(choosing, line, others);
}

function topicsIn({ world }: Workshop, line: LineId): readonly Topic[] {
  return topicsOf(line, world.scripts.sameOrder.orderIdPrefix);
}

function isAboutNoneOf(shop: Workshop, line: LineId, topics: readonly Topic[]): boolean {
  return !topicsIn(shop, line).some((topic) => topics.includes(topic));
}

function likeliest(choosing: Choosing, line: LineId, lines: readonly LineId[]): LineId | undefined {
  const { shop, inVisit } = choosing;
  const { library, voice } = shop.world;
  const syllables = (one: LineId) => library.lengthOf({ line: one, voice })?.syllables ?? 0;
  const length = syllables(line);
  const isQuestion = library.isQuestion(line);
  const nearest = lines
    .filter((one) => one !== line)
    .map((one) => ({
      one,
      distance:
        Number(inVisit.has(one)) * 200 +
        Number(library.isQuestion(one) !== isQuestion) * 100 +
        Math.abs(syllables(one) - length),
    }))
    .toSorted((first, next) => first.distance - next.distance)
    .slice(0, mostToTurnAbout);
  const found = nearest[choosing.count % nearest.length]?.one;
  choosing.count += 1;
  if (found !== undefined) isPlayable(shop, { line: found, voice });
  return found;
}

const topicsByLine: ReadonlyMap<LineId, readonly Topic[]> = topicsOfLines();

function topicsOfLines(): ReadonlyMap<LineId, readonly Topic[]> {
  const found = new Map<LineId, readonly Topic[]>();
  const all: readonly Topic[] = [
    "food",
    "buying",
    "ride",
    "day",
    "feeling",
    "self",
    "likes",
    "home",
  ];
  for (const topic of all) {
    for (const line of linesAbout[topic]) found.set(line, [...(found.get(line) ?? []), topic]);
  }
  return found;
}

const mostToTurnAbout = 4;
