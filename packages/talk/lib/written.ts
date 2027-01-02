import { dueAnywhere, dueHere, mostOldLines, returnsBesideBigTalk, type Due } from "./beats.ts";
import {
  compile,
  isPlace,
  place,
  turnsFor,
  whoSpeaks,
  type Setting,
  type Workshop,
} from "./compile.ts";
import type { LineId } from "./lines.ts";
import type { PersonId, Place } from "./people.ts";
import { ownLinesIn } from "./script-lines.ts";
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
import type { Beat, Part, Planned } from "./visit.ts";

export interface TalkOfEvening {
  readonly held: BigTalk | undefined;
  readonly missing: readonly LineId[];
}

export function compileWritten(
  shop: Workshop,
  { place: start, whole }: WrittenForm,
  { held: bigTalk, missing }: TalkOfEvening,
): readonly Part[] | undefined {
  const pieces = piecesOf(shop, whole, bigTalk);
  const turns = pieces.flatMap((piece) => (piece.is === "turns" ? piece.turns : []));
  const spoken = bigTalk === undefined ? turns : [...turns, ...bigTalk.turns];
  const besides = new Set<LineId>(ownLinesIn(spoken).flatMap(linesOf));
  const mistakes = turns.filter(
    (turn) => typeof turn === "object" && (turn.type === "mistaken" || turn.type === "plate"),
  ).length;
  const parts: Part[] = [{ beat: "answer", turns: [place(start)] }];
  let here = start;
  for (const [index, piece] of pieces.entries()) {
    const to = speakerAfter(pieces.slice(index + 1));
    const made =
      piece.is === "turns"
        ? compile(shop, piece.turns, { grows: growsIn(shop), ...(to !== undefined && { to }) })
        : piece.is === "talk"
          ? compileBigTalk(shop, piece.talk)
          : returnsAt(
              shop,
              { place: here, who: speakerBefore(pieces.slice(0, index)) ?? to },
              {
                besides,
                mistakes,
                missing: new Set(missing),
                room: bigTalk === undefined ? mostOldLines : returnsBesideBigTalk,
              },
            );
    if (made === undefined) return undefined;
    parts.push({ beat: piece.beat, turns: made });
    here = made.findLast((turn) => turn.is === "place")?.place ?? here;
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
}

interface PlaceOfReturns {
  readonly place: Place;
  readonly who: PersonId | undefined;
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
}

interface PieceOfTalk extends InBeat {
  readonly is: "talk";
  readonly talk: BigTalk;
}

type Piece = PieceOfTurns | PieceOfReturns | PieceOfTalk;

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
    else if (turn.type === "returns-here") pieces.push({ is: "returns", beat });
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

type OfOneLength = Exclude<WrittenTurn, LengthsOf<WrittenTurn>>;

function returnsAt(
  shop: Workshop,
  { place: where, who }: PlaceOfReturns,
  due: Due,
): readonly Planned[] {
  if (who !== undefined) return dueHere(shop, due, { place: where, who });
  return [...dueAnywhere(shop, due), place(where)];
}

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

function growsIn({ hasRoomForNew, minutes }: Workshop): Setting["grows"] {
  if (!hasRoomForNew) return "nothing";
  return minutes === 1 ? "short" : "anything";
}

function isSaidAloud(turn: Turn): boolean {
  return typeof turn === "object" && ["you", "says", "at"].includes(turn.type);
}
