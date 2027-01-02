import {
  dueAnywhere,
  dueHere,
  isBelieved,
  questionsIn,
  returnsBesideBigTalk,
  roomBeside,
  type Due,
} from "./beats.ts";
import {
  compile,
  isPlace,
  ownLine,
  place,
  turnsFor,
  whoSpeaks,
  type Setting,
  type Workshop,
} from "./compile.ts";
import type { LineId } from "./lines.ts";
import type { PersonId, Place } from "./people.ts";
import { ownLinesIn, voicesIn } from "./script-lines.ts";
import {
  at,
  linesOf,
  type BigTalk,
  type LengthsOf,
  type Turn,
  type Turns,
  type Written,
  type WrittenTurn,
} from "./script.ts";
import type { Beat, Part, Planned, PlannedPlace } from "./visit.ts";

export interface TalkOfEvening {
  readonly held: BigTalk | undefined;
  readonly missing: readonly LineId[];
}

export function compileWritten(
  shop: Workshop,
  { place: start, whole, notTonight = [] }: WrittenForm,
  tonight: TalkOfEvening,
): readonly Part[] | undefined {
  const pieces = piecesOf(shop, whole, tonight.held);
  let due = dueBeside(shop, pieces, { ...tonight, notTonight });
  let here = place(start, { things: [], isEvening: false });
  const parts: Part[] = [{ beat: "answer", turns: [here] }];
  for (const [index, piece] of pieces.entries()) {
    const before = speakerBefore(pieces.slice(0, index));
    const after = speakerAfter(pieces.slice(index + 1));
    const made = compilePiece(shop, piece, { here, before, after, due });
    if (made === undefined) return undefined;
    parts.push({ beat: piece.beat, turns: made });
    if (piece.is === "returns") due = afterReturns(due, made);
    else here = made.findLast((turn) => turn.is === "place") ?? here;
  }
  return parts;
}

export function hasPlaceForTalk({ whole }: WrittenForm): boolean {
  return whole.some((turn) => typeof turn === "object" && turn.type === "big-talk-here");
}

export function compileBigTalk(shop: Workshop, talk: BigTalk): readonly Planned[] | undefined {
  const setting: Setting = { grows: "nothing", isUnaided: true };
  const first = compile(shop, talk.turns, setting);
  const again = shop.minutes === 6 ? compile(shop, talk.turns.filter(isSaidAloud), setting) : [];
  if (first === undefined || again === undefined) return undefined;
  const last = first.findLastIndex(({ is }) => is === "line") + 1;
  const held: Planned = { is: "held", talk: talk.id };
  return [place(talk.place), ...first.slice(0, last), held, ...first.slice(last), ...again];
}

interface WrittenForm {
  readonly place: Place;
  readonly whole: Written;
  readonly notTonight?: readonly LineId[];
}

interface BesideDue extends TalkOfEvening {
  readonly notTonight: readonly LineId[];
}

interface InBeat {
  readonly beat: Beat;
}

interface PieceOfTurns extends InBeat {
  readonly is: "turns";
  readonly turns: Turns;
}

interface PieceOfReturns extends InBeat {
  readonly is: "returns";
  readonly who: PersonId | undefined;
}

interface PieceOfTalk extends InBeat {
  readonly is: "talk";
  readonly talk: BigTalk;
}

type Piece = PieceOfTurns | PieceOfReturns | PieceOfTalk;

interface AroundPiece {
  readonly here: PlannedPlace;
  readonly before: PersonId | undefined;
  readonly after: PersonId | undefined;
  readonly due: Due;
}

function compilePiece(
  shop: Workshop,
  piece: Piece,
  { here, before, after, due }: AroundPiece,
): readonly Planned[] | undefined {
  switch (piece.is) {
    case "turns": {
      const grows = shop.hasRoomForNew ? "anything" : "nothing";
      const setting: Setting = { grows, ...(after !== undefined && { to: after }) };
      return compile(shop, piece.turns, setting);
    }
    case "talk":
      return compileBigTalk(shop, piece.talk);
    case "returns": {
      const who = piece.who ?? before ?? after;
      const made =
        who === undefined ? dueAnywhere(shop, due) : dueHere(shop, due, { place: here.place, who });
      return [...made, here];
    }
  }
}

function dueBeside(
  shop: Workshop,
  pieces: readonly Piece[],
  { held, missing, notTonight }: BesideDue,
): Due {
  const turns = pieces.flatMap((piece) => (piece.is === "turns" ? piece.turns : []));
  const spoken = held === undefined ? turns : [...turns, ...held.turns];
  const own = ownLinesIn(turns).flatMap((lines) => ownLine(trial(shop), lines) ?? []);
  const isNew = (line: LineId) => shop.world.memory.knownLine(line).isNew;
  const teaches = shop.newLines > 0 && own.some(isNew);
  return {
    besides: new Set(ownLinesIn(spoken).flatMap(linesOf)),
    notTonight,
    askedInVisit: new Set(voicesIn(spoken)),
    cameAlready: new Set(own.filter((line) => shop.world.memory.knownLine(line).isDue)).size,
    placesLeft: pieces.filter((piece) => piece.is === "returns").length,
    mistakes: turns.filter(isMistake).length,
    missing: new Set(missing),
    room: held === undefined ? roomBeside(shop, teaches) : returnsBesideBigTalk,
  };
}

function isMistake(turn: Turn): boolean {
  return typeof turn === "object" && (turn.type === "mistaken" || turn.type === "plate");
}

function afterReturns(due: Due, made: readonly Planned[]): Due {
  const came = made.filter((turn) => turn.is === "exchange");
  const asked = came.flatMap(({ turns }) => questionsIn(turns));
  return {
    ...due,
    askedInVisit: new Set([...due.askedInVisit, ...asked]),
    besides: new Set([...due.besides, ...came.map(({ line }) => line)]),
    cameAlready: due.cameAlready + came.filter(({ needs }) => needs === "old-place").length,
    placesLeft: due.placesLeft - 1,
    mistakes: due.mistakes + came.filter(({ turns }) => turns.some(isBelieved)).length,
  };
}

function piecesOf(
  shop: Workshop,
  written: Written,
  bigTalk: BigTalk | undefined,
): readonly Piece[] {
  const pieces: Piece[] = [];
  let beat: Beat = "answer";
  const add = (turns: Turns) => {
    const last = pieces.at(-1);
    if (last?.is === "turns" && last.beat === beat) pieces.pop();
    const before = last?.is === "turns" && last.beat === beat ? last.turns : [];
    pieces.push({ is: "turns", beat, turns: [...before, ...turns] });
  };
  for (const turn of inThisLength(shop, written)) {
    if (typeof turn === "string") add([turn]);
    else if (turn.type === "beat") ({ beat } = turn);
    else if (turn.type === "returns-here") pieces.push({ is: "returns", beat, who: turn.who });
    else if (turn.type !== "big-talk-here") add([turn]);
    else if (bigTalk === undefined) add(turn.instead);
    else pieces.push({ is: "talk", beat: "big-talk", talk: bigTalk });
  }
  return pieces;
}

function inThisLength(shop: Workshop, written: Written): readonly OfOneLength[] {
  return written.flatMap((turn) =>
    typeof turn === "object" && turn.type === "lengths"
      ? inThisLength(shop, turnsFor(shop, turn))
      : [turn],
  );
}

function trial(shop: Workshop): Workshop {
  return { ...shop, leastTimes: new Map<string, number>() };
}

type OfOneLength = Exclude<WrittenTurn, LengthsOf<WrittenTurn>>;

function speakerBefore(before: readonly Piece[]): PersonId | undefined {
  const turns = before.flatMap(turnsOf);
  return turns
    .slice(turns.findLastIndex(isPlace) + 1)
    .flatMap(whoSpeaks)
    .at(-1);
}

function speakerAfter(after: readonly Piece[]): PersonId | undefined {
  const turns = after.flatMap(turnsOf);
  const end = turns.findIndex(isPlace);
  return turns.slice(0, end === -1 ? undefined : end).flatMap(whoSpeaks)[0];
}

function turnsOf(piece: Piece): Turns {
  switch (piece.is) {
    case "turns":
      return piece.turns;
    case "talk":
      return [at(piece.talk.place), ...piece.talk.turns];
    case "returns":
      return [];
  }
}

function isSaidAloud(turn: Turn): boolean {
  return typeof turn === "object" && ["you", "says", "quote", "at", "first-of"].includes(turn.type);
}
