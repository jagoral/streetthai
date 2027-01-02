import {
  dueAnywhere,
  dueHere,
  isBelieved,
  lookingBack,
  questionsIn,
  returnsBesideBigTalk,
  newBesideStory,
  roomBeside,
  type Due,
  type DueHere,
} from "./beats.ts";
import { lastingLines, linesOfExchange, toldLines, withClaims, type Claims } from "./claims.ts";
import {
  compile,
  isPlace,
  ownLine,
  place,
  story,
  turnsFor,
  whoSpeaks,
  type Setting,
  type Workshop,
} from "./compile.ts";
import type { AnswerList, LineId } from "./lines.ts";
import type { PersonId, Place } from "./people.ts";
import { allLinesIn, listsIn, ownLinesIn, voicesIn } from "./script-lines.ts";
import {
  at,
  linesOf,
  type BigTalk,
  type BigTalkHere,
  type LengthsOf,
  type Turn,
  type Turns,
  type Written,
  type WrittenTurn,
} from "./script.ts";
import type { Beat, Part, Planned, PlannedExchange, PlannedPlace } from "./visit.ts";

export interface TalkOfEvening {
  readonly held: BigTalk | undefined;
  readonly missing: readonly LineId[];
}

export function compileWritten(
  shop: Workshop,
  { place: start, whole, notTonight = [], tellsOf = [] }: WrittenForm,
  tonight: TalkOfEvening,
): readonly Part[] | undefined {
  const pieces = piecesOf(shop, whole, tonight.held);
  let due = dueBeside(shop, pieces, { ...tonight, notTonight, tellsOf });
  let here = place(start, { things: [], isEvening: false });
  const parts: Part[] = [{ beat: "answer", turns: [here] }];
  for (const [index, piece] of pieces.entries()) {
    const before = speakerBefore(pieces.slice(0, index));
    const after = speakerAfter(pieces.slice(index + 1));
    const made = compilePiece(shop, piece, { here, before, after, due });
    if (made === undefined) return undefined;
    parts.push({ beat: piece.beat, turns: made.turns });
    if (piece.is === "returns") due = afterReturns(shop, due, made);
    else here = made.turns.findLast((turn) => turn.is === "place") ?? here;
  }
  const earlier = lookingBack(shop, due.earlier);
  return earlier.length === 0 ? parts : [{ beat: "comes-back", turns: earlier }, ...parts];
}

export function hasPlaceForTalk({ whole }: WrittenForm): boolean {
  return whole.some((turn) => typeof turn === "object" && turn.type === "big-talk-here");
}

export function compileBigTalk(shop: Workshop, talk: BigTalk): readonly Planned[] | undefined {
  const setting: Setting = { grows: "nothing", isUnaided: true };
  const first = compile(shop, talk.turns, setting);
  const again = shop.minutes === 6 ? compile(shop, talkAlone(talk.turns), setting) : [];
  if (first === undefined || again === undefined) return undefined;
  const last = first.findLastIndex(({ is }) => is === "line") + 1;
  const held: Planned = { is: "held", talk: talk.id };
  const before = again.length === 0 ? [] : [story(onceMore)];
  return [
    place(talk.place),
    ...first.slice(0, last),
    held,
    ...first.slice(last),
    ...before,
    ...again,
  ];
}

interface WrittenForm {
  readonly place: Place;
  readonly whole: Written;
  readonly notTonight?: readonly LineId[];
  readonly tellsOf?: readonly string[];
}

interface BesideDue extends TalkOfEvening {
  readonly notTonight: readonly LineId[];
  readonly tellsOf: readonly string[];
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
): DueHere | undefined {
  switch (piece.is) {
    case "turns": {
      const grows = shop.hasRoomForNew ? "anything" : "nothing";
      const setting: Setting = { grows, ...(after !== undefined && { to: after }) };
      return withoutLookBack(compile(shop, piece.turns, setting));
    }
    case "talk":
      return withoutLookBack(compileBigTalk(shop, piece.talk));
    case "returns": {
      const who = piece.who ?? before ?? after;
      if (who === undefined) return withoutLookBack([...dueAnywhere(shop, due), here]);
      const made = dueHere(shop, due, { place: here.place, who });
      return { ...made, turns: [...made.turns, here] };
    }
  }
}

function withoutLookBack(turns: readonly Planned[] | undefined): DueHere | undefined {
  return turns && { turns, earlier: [] };
}

function dueBeside(
  shop: Workshop,
  pieces: readonly Piece[],
  { held, missing, notTonight, tellsOf }: BesideDue,
): Due {
  const turns = pieces.flatMap((piece) => (piece.is === "turns" ? piece.turns : []));
  const spoken = held === undefined ? turns : [...turns, ...held.turns];
  const own = ownLinesIn(turns).flatMap((lines) => ownLine(trial(shop), lines) ?? []);
  const isNew = (line: LineId) => shop.world.memory.knownLine(line).isNew;
  const teaches = new Set(own.filter(isNew));
  const forNextTalk =
    held === undefined && teaches.size <= mostNewBesideTalkLine
      ? shop.neededForTalks.slice(0, 1)
      : [];
  const ownDue = new Set(own.filter((line) => shop.world.memory.knownLine(line).isDue)).size;
  const wanted = {
    besides: new Set(ownLinesIn(spoken).flatMap(linesOf)),
    missing: new Set([...missing, ...forNextTalk]),
  };
  const besideIt = newBesideStory(shop, wanted).length;
  const room = roomBeside(shop, { ofStory: teaches.size, besideIt }) - ownDue;
  const ofStory: Claims = new Map(
    tellsOf.map((about) => [about, new Set(["what the story tells"])]),
  );
  return {
    ...wanted,
    notTonight,
    askedInVisit: new Set(voicesIn(spoken)),
    said: withClaims(shop.world, new Map([...ofStory, ...ofYesterday]), [
      ...toldLines(shop.world.scripts, allLinesIn(spoken)),
      ...listsIn(spoken).flatMap((list) => linesOfList(shop, list)),
    ]),
    saidEarlier: ofStory,
    earlier: [],
    tells: tellsOf,
    placesLeft: pieces.filter((piece) => piece.is === "returns").length,
    mistakes: turns.filter(isMistake).length,
    room: held === undefined ? room : Math.min(returnsBesideBigTalk, room),
  };
}

function linesOfList({ world }: Workshop, list: AnswerList): readonly LineId[] {
  return world.library
    .answersIn(list)
    .flatMap(({ line, kinds = [] }) => [line, ...kinds.map((kind) => kind.line)])
    .filter((line) => line !== undefined);
}

function isMistake(turn: Turn): boolean {
  return typeof turn === "object" && (turn.type === "mistaken" || turn.type === "plate");
}

function afterReturns(shop: Workshop, due: Due, { turns: made, earlier }: DueHere): Due {
  const came = made.filter((turn) => turn.is === "exchange");
  const told = earlier
    .filter(({ isForOther }) => isForOther !== true)
    .flatMap(({ turns }) => linesOfExchange(shop.world, turns));
  const isOld = ({ line }: Pick<PlannedExchange, "line">) =>
    !shop.world.memory.knownLine(line).isNew;
  const lines = came.flatMap((one) => linesOfExchange(shop.world, one.turns));
  const asked = [...came, ...earlier].flatMap(({ turns }) => questionsIn(turns));
  return {
    ...due,
    askedInVisit: new Set([...due.askedInVisit, ...asked]),
    said: withClaims(shop.world, due.said, [...lines, ...lastingLines(shop.world, told)]),
    saidEarlier: withClaims(shop.world, due.saidEarlier, [...lines, ...told]),
    earlier: [...due.earlier, ...earlier],
    besides: new Set([...due.besides, ...[...came, ...earlier].map(({ line }) => line)]),
    room: due.room - [...came, ...earlier].filter(isOld).length,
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
  for (const turn of inThisVisit(shop, written, bigTalk)) {
    if (typeof turn === "string") add([turn]);
    else if (turn.type === "beat") ({ beat } = turn);
    else if (turn.type === "returns-here") pieces.push({ is: "returns", beat, who: turn.who });
    else if (turn.type === "held-here")
      pieces.push({ is: "talk", beat: "big-talk", talk: turn.talk });
    else add([turn]);
  }
  return pieces;
}

function inThisVisit(
  shop: Workshop,
  written: Written,
  talk: BigTalk | undefined,
): readonly OfThisVisit[] {
  return written.flatMap((turn): readonly OfThisVisit[] => {
    if (typeof turn === "string") return [turn];
    switch (turn.type) {
      case "lengths":
        return inThisVisit(shop, turnsFor(shop, turn), talk);
      case "big-talk-here":
        return talk === undefined
          ? inThisVisit(shop, turn.instead, talk)
          : [{ type: "held-here", talk }];
      default:
        return [turn];
    }
  });
}

function trial(shop: Workshop): Workshop {
  return { ...shop, leastTimes: new Map<string, number>() };
}

interface HeldHere {
  readonly type: "held-here";
  readonly talk: BigTalk;
}

type OfThisVisit = Exclude<WrittenTurn, LengthsOf<WrittenTurn> | BigTalkHere> | HeldHere;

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

/** What is said aloud, and the sentence right before a line of the Learner, which says why they say it. */
function talkAlone(turns: Turns): Turns {
  return turns.filter((turn, index) => {
    if (typeof turn === "object") return saidAloud.has(turn.type);
    const next = turns[index + 1];
    return typeof next === "object" && next.type === "you";
  });
}

const saidAloud: ReadonlySet<string> = new Set(["you", "says", "quote", "at", "first-of"]);

const mostNewBesideTalkLine = 1;

/** The last Evening has told what the Learner did yesterday, so only a look back asks about it. */
const ofYesterday: Claims = new Map([["day", new Set(["what the last Evening tells"])]]);

const onceMore = "Now only the talking, once more from the start.";
