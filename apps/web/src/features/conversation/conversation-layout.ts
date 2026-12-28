import type { TrailSize } from "../steps/trail.ts";
import { isAsking, isFromMemory, type ConversationRun } from "./conversation-run.ts";
import type { ConversationStep } from "./conversation-steps.ts";
import type { FittedConversationLine, LineRoom } from "./line-fit.ts";
import type { PageRoom } from "./use-page-room.ts";

/** Lengths of the page for the window it stands in. All in px. */
export interface ConversationLayout {
  readonly pad: number;
  /** The space that a line leaves. A line of one row stands where every other line of one row does. */
  readonly spaceAround: (line: FittedConversationLine | undefined) => Space;
  readonly line: LineRoom;
  /** The room of a line on the page with the Learner's lines. */
  readonly ownLine: LineRoom;
  readonly meaningSize: number;
  /** Whether the name of the open line stands under the two buttons of the header, because all three do not fit beside each other. */
  readonly hasNameBelow: boolean;
  /** `undefined` where the page is too narrow for the strokes. */
  readonly trail: TrailSize | undefined;
  /** Whether the player, and the buttons under the Learner's lines, stay at the bottom while the page scrolls. */
  readonly hasFixedButtons: boolean;
  /** Whether the page has to save room. */
  readonly isLow: boolean;
}

export interface Space {
  /** Over the small line, in px. */
  readonly above: number;
  /** Between the small line and the large one, in px. */
  readonly between: number;
}

export interface LayoutOptions {
  readonly isWide: boolean;
  /** How large the text is: 1 is its usual size. On a desktop everything grows with it. */
  readonly scale: number;
  readonly run: ConversationRun;
  readonly step: ConversationStep | undefined;
}

/** Lays the page out. One column of at most 480 px, or the window of a desktop. */
export function conversationLayout(
  { width, height }: PageRoom,
  { isWide, scale, run, step }: LayoutOptions,
): ConversationLayout {
  const asks = isAsking(run);
  if (isWide) return wideLayout({ width, height, scale, asks, run, step });
  const pad = width < 360 ? 20 : 24;
  const column = width - 2 * pad;
  const isLow = height < 640;
  const headerRoom = column + 24 - 44 - (width < 380 ? 104 : 146) * scale - 16;
  const lineRoom =
    height -
    (isLow ? besidesLine - 34 : besidesLine) -
    noteHeight(step) * scale -
    textOverLine * (scale - 1) -
    (hasTextButton(run, step) ? 44 : 0);
  const inRows = (rows: number) =>
    (lineRoom - rows * meaningRow * scale - (rows - 1) * 14) / (rows * rowShare);
  const largest = Math.min(height < 700 ? 44 : 60, Math.max(34, Math.floor(inRows(1))));
  return {
    pad,
    spaceAround(line) {
      const rows = line?.rows ?? 1;
      const taken = rows > 1 ? 104 + 72 + (line?.height ?? 0) : 350;
      const larger = textOverLine * (scale - 1);
      const free = Math.max(0, height - 52 - 66 - 120 - taken - larger);
      return {
        above: asks ? (height >= 800 ? 27 : 0) : Math.round(free * 0.34),
        between: Math.min(22, 6 + Math.round(free * 0.2)),
      };
    },
    line: {
      width: column,
      largest: asks ? (height < 700 ? 44 : 60) : largest,
      largestInTwoRows: Math.min(46, Math.max(22, Math.floor(inRows(2)))),
      smallest: step?.key === "ask-country" || step?.key === "ask-work" ? 20 : 34,
      least: 19,
      meaningHeight: meaningRow * scale,
    },
    ownLine: ownRoom(column, 19),
    meaningSize: 15 * scale,
    hasNameBelow: headerRoom < 100 * scale,
    trail: trailFor(headerRoom),
    hasFixedButtons: height >= 540,
    isLow,
  };
}

/** How high a row of a line is on a phone without its meanings, for each px of its letters. */
const rowShare = 2.84;
const meaningRow = 26;
/** What stands over and under a line on a phone: the top, the small line, the titles, the gaps and the player. */
const besidesLine = 382;
/** How much of that is text, which grows with the text size: the small line, the titles and who speaks. */
const textOverLine = 122;

/** The room for the note under a line on a phone. */
function noteHeight(step: ConversationStep | undefined): number {
  if (step?.key === "hello") return 84;
  return step?.key === "nice" ? 62 : 40;
}

/** Whether "Show the words" or "Write your name" can stand with the line. */
function hasTextButton(run: ConversationRun, step: ConversationStep | undefined): boolean {
  return isFromMemory(run) ? step?.speaker === "you" : step?.key === "own-name";
}

interface WideOptions extends Pick<LayoutOptions, "run" | "step"> {
  readonly width: number;
  readonly height: number;
  readonly scale: number;
  readonly asks: boolean;
}

function wideLayout({ width, height, scale, asks, run, step }: WideOptions): ConversationLayout {
  const pad = width < 1200 ? 48 : 88;
  const column = width - 2 * pad;
  const isLow = height < 860 * scale;
  const besidesLow = besidesLowLine({ step, hasTwoRows: asks && column < 1060 * scale }) * scale;
  const lineRoom = isLow
    ? height - besidesLow - Math.min(48, Math.max(0, height - 600) * 0.3)
    : height - besidesHighLine(run, step);
  const tall = Math.min(isLow ? 88 : 126, Math.max(26, lineRoom / wideRowShare));
  const inTwoRows = Math.min(72, Math.max(28, (lineRoom - 14 - 40 * scale) / (2 * wideRowShare)));
  return {
    pad,
    spaceAround(line) {
      const rows = line?.rows ?? 1;
      const usual = step?.key === "hello" ? 460 : 430;
      const taken = rows > 1 ? 112 + 74 + (line?.height ?? 0) : usual;
      const free = isLow
        ? Math.max(0, height - besidesLow + 40 * scale - (line?.height ?? 0))
        : Math.max(0, height - 88 - 84 - 120 - taken);
      return {
        above: Math.round(free * 0.3),
        between: Math.min(20, 6 + Math.round(free * 0.2)),
      };
    },
    line: {
      width: hasLetterHelp(run, step) ? column - letterHelpWidth * scale : column,
      largest: asks ? Math.min(tall, 68) : tall,
      largestInTwoRows: inTwoRows,
      smallest: asks ? 20 : Math.min(60, tall, inTwoRows),
      least: 19,
      meaningHeight: 40 * scale,
    },
    ownLine: ownRoom(
      Math.min(560, column - 516),
      isLow ? Math.min(27, Math.max(17, (height - 108 * scale) / 5 / 2.95 - 16.5 * scale)) : 27,
    ),
    meaningSize: 20 * scale,
    hasNameBelow: false,
    trail: wideTrail,
    hasFixedButtons: height >= 420 * scale,
    isLow,
  };
}

/** Whether a new letter is explained left of the line. */
function hasLetterHelp({ place }: ConversationRun, step: ConversationStep | undefined): boolean {
  return place.part === "learn" && step?.key === "own-name";
}

/** The explanation of a new letter and the space beside it, in frame px. */
const letterHelpWidth = 400;

/** How high a row of a line is on a desktop without its meanings, for each px of its letters. */
const wideRowShare = 2.95;

interface LowLineOptions extends Pick<LayoutOptions, "step"> {
  /** Whether the answers about the work need a second row. */
  readonly hasTwoRows: boolean;
}

/** What stands over and under a line in a low window, where the page draws together. */
function besidesLowLine({ step, hasTwoRows }: LowLineOptions): number {
  if (step?.key === "ask-work" && hasTwoRows) return 526;
  if (step?.key === "own-hello") return 486;
  return step?.key === "hello" ? 476 : 468;
}

function besidesHighLine(run: ConversationRun, step: ConversationStep | undefined): number {
  return (
    88 +
    84 +
    120 +
    268 +
    (step?.key === "hello" ? 30 : 0) +
    (step?.key === "own-name" || isFromMemory(run) ? 46 : 0)
  );
}

function ownRoom(width: number, largest: number): LineRoom {
  return {
    width,
    largest,
    largestInTwoRows: 24,
    smallest: 16,
    least: 16,
    meaningHeight: 0,
  };
}

const wideTrail: TrailSize = { stroke: 26, gap: 8, high: 12 };
const phoneTrail: TrailSize = { stroke: 20, gap: 6, high: 10 };
const most = 11;

/** Kept by width, because the strokes are drawn again only for another object. */
const narrow = new Map<number, TrailSize>();

function trailFor(free: number): TrailSize | undefined {
  if (most * 26 - 6 <= free) return phoneTrail;
  const stroke = Math.floor((free - 4 * (most - 1)) / most);
  if (stroke < 6) return undefined;
  const kept = narrow.get(stroke) ?? { stroke, gap: 4, high: 10 };
  narrow.set(stroke, kept);
  return kept;
}
