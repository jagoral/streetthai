import {
  meanNearlyTheSame,
  onlyToGuests,
  onlyWhere,
  ruledOut,
  ruledOutByAnOrder,
} from "./data/second-lines.ts";
import { linesAbout, topics, topicsAt, type Topic } from "./data/line-topics.ts";
import { isPlayable, type Workshop } from "./compile.ts";
import type { LineId } from "./lines.ts";
import type { Place, Speaker } from "./people.ts";
import { ownLinesOfScripts } from "./script-lines.ts";
import type { Check, LineUse, OtherLine, Part, Planned, PlannedLine, ServedLine } from "./visit.ts";

/**
 * Puts a second line beside each line that the Learner says from memory, for whoever doesn't speak: they choose between
 * the two. It is one that they know and that doesn't fit there, or that somebody mixed up with theirs. Two right answers
 * have none, and neither has an answer that the Learner picks only during the visit.
 */
export function withOtherLines(shop: Workshop, parts: readonly Part[]): readonly Part[] {
  const choosing: Choosing = {
    shop,
    known: knownLines(shop),
    inVisit: new Set(parts.flatMap(({ turns }) => ownLinesPlanned(turns))),
    taken: new Set(),
  };
  let here: Heard = { place: "desk", line: undefined };
  return parts.map((part) => {
    const turns = throughTurns(choosing, part.turns, here);
    here = lastHeard(part.turns, here);
    return { ...part, turns };
  });
}

interface Choosing {
  readonly shop: Workshop;
  readonly known: readonly LineId[];
  readonly inVisit: ReadonlySet<LineId>;
  /** The second lines of this visit so far. */
  readonly taken: Set<LineId>;
}

interface Heard {
  readonly place: Place;
  readonly line: LineId | undefined;
}

interface Asked extends Heard {
  /** Whom the Learner tells it. */
  readonly to: Speaker | null;
}

function knownLines({ world }: Workshop): readonly LineId[] {
  return ownLinesOfScripts(world.scripts).filter(
    (line) =>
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

function throughUse(choosing: Choosing, { use, to }: PlannedLine, heard: Heard): LineUse {
  const here = { ...heard, to };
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

function withOther(choosing: Choosing, check: Check, here: Asked): Check {
  if (check.either !== null || check.asked !== null) return check;
  const line = check.belief?.clip.line ?? here.line;
  const other = secondLine(choosing, check, { ...here, line });
  return other === undefined ? check : { ...check, other: placed(choosing, other) };
}

/**
 * What somebody mixed up with their line comes first, and then an answer that the story rules out. Under the English it
 * can also be another line that one says to this person here. There is none rather than one that nobody would say.
 */
function secondLine(choosing: Choosing, check: Check, here: Asked): LineId | undefined {
  const { shop, known } = choosing;
  const mixedUp = lineMixedUp(shop, check);
  if (mixedUp !== undefined && isRested(choosing, mixedUp)) return mixedUp;
  const contrary = check.belief?.isRight === true ? [] : ruledOutBeside(shop, check.line);
  const untrue = known.filter((one) => contrary.includes(one));
  return (
    mostRested(choosing, check.line, untrue) ??
    (check.showsMeaning ? lineThatMeansElse(choosing, check, here) : undefined)
  );
}

function ruledOutBeside(shop: Workshop, line: LineId): readonly LineId[] {
  return ruledOut[line] ?? (isOrder(shop, line) ? ruledOutByAnOrder : []);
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
  choosing: Choosing,
  served: Readonly<Record<LineId, ServedLine>>,
): Readonly<Record<LineId, ServedLine>> {
  const { shop } = choosing;
  const { voice } = shop.world;
  const canStand = new Map(
    Object.values(served).map(({ line }) => [line, isRested(choosing, line)] as const),
  );
  return Object.fromEntries(
    Object.entries(served).map(([line, one]) => [
      line,
      canStand.get(one.line) === true && isPlayable(shop, { line: one.line, voice })
        ? { ...one, other: placed(choosing, one.line) }
        : one,
    ]),
  );
}

function placed({ shop, taken }: Choosing, line: LineId): OtherLine {
  taken.add(line);
  return { line, isFirst: shop.random() < 0.5 };
}

/** It hasn't stood beside another line in this visit, or in the last one. */
function isRested({ shop, taken }: Choosing, line: LineId): boolean {
  return !taken.has(line) && visitsSince(shop, line) > 1;
}

function visitsSince({ street }: Workshop, line: LineId): number {
  const stood = street.stoodBeside[line];
  return stood === undefined ? longAgo : Math.min(longAgo, street.visits - stood);
}

function isSaidHere(shop: Workshop, line: LineId, { place, to }: Asked): boolean {
  if (onlyToGuests.includes(line)) return to?.id === "guest";
  const bound = isOrder(shop, line)
    ? (["buying"] as const)
    : topics.filter((topic) => onlyWhere[topic]?.includes(line) === true);
  return bound.length === 0 || bound.some((topic) => topicsAt[place].includes(topic));
}

function lineThatMeansElse(choosing: Choosing, { line }: Check, here: Asked): LineId | undefined {
  const { shop, known } = choosing;
  const near = [line, ...(here.line === undefined ? [] : [here.line])];
  const open = near.flatMap((one) => topicsIn(shop, one));
  const apart = known.filter(
    (one) =>
      isSaidHere(shop, one, here) &&
      !meanNearlyTheSame.some((same) => same.includes(line) && same.includes(one)),
  );
  const isClose = (one: LineId) => !isAboutNoneOf(shop, one, open);
  return mostRested(choosing, line, apart.filter(isClose)) ?? mostRested(choosing, line, apart);
}

function isOrder({ world }: Workshop, line: LineId): boolean {
  return line.startsWith(world.scripts.sameOrder.orderIdPrefix);
}

function topicsIn(shop: Workshop, line: LineId): readonly Topic[] {
  if (isOrder(shop, line)) return ["food"];
  return topicsByLine.get(line) ?? topicsByLine.get(line.replace(/#\d+$/, "")) ?? [];
}

function isAboutNoneOf(shop: Workshop, line: LineId, open: readonly Topic[]): boolean {
  return !topicsIn(shop, line).some((topic) => open.includes(topic));
}

/** Of the lines that are a question as this one is, or none as it is, the one that hasn't stood there for longest. */
function mostRested(
  choosing: Choosing,
  line: LineId,
  lines: readonly LineId[],
): LineId | undefined {
  const { shop, inVisit } = choosing;
  const { library, voice } = shop.world;
  const syllables = (one: LineId) => library.lengthOf({ line: one, voice })?.syllables ?? 0;
  const length = syllables(line);
  const isQuestion = library.isQuestion(line);
  const found = lines
    .filter(
      (one) => one !== line && isRested(choosing, one) && library.isQuestion(one) === isQuestion,
    )
    .map((one) => ({
      one,
      cost:
        Number(inVisit.has(one)) * longAgo -
        visitsSince(shop, one) +
        Math.abs(syllables(one) - length),
    }))
    .toSorted((first, next) => first.cost - next.cost)[0]?.one;
  if (found !== undefined) isPlayable(shop, { line: found, voice });
  return found;
}

const topicsByLine: ReadonlyMap<LineId, readonly Topic[]> = topicsOfLines();

function topicsOfLines(): ReadonlyMap<LineId, readonly Topic[]> {
  const found = new Map<LineId, readonly Topic[]>();
  for (const topic of topics) {
    for (const line of linesAbout[topic]) found.set(line, [...(found.get(line) ?? []), topic]);
  }
  return found;
}

const longAgo = 20;
