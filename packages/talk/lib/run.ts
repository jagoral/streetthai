import type { Voice } from "@streetthai/content";
import type { CheckResult, Day } from "@streetthai/progress";
import { afterTurn, helpAfter, newLineState, resultOf, servedAfter, startCheck } from "./checks.ts";
import { voiceOfBelief } from "./compile.ts";
import type { Answer, LineId } from "./lines.ts";
import { mostLettersOfOwnWord, pick, type Does, type Move } from "./moment.ts";
import type { Fact, TalkRecord } from "./record.ts";
import type { WordOf } from "./script.ts";
import {
  clipKey,
  stepsIn,
  stepsInAnyCase,
  type Check,
  type CheckState,
  type Chosen,
  type Grow,
  type LineUse,
  type Open,
  type Planned,
  type PlannedDay,
  type PlannedLine,
  type PlannedOption,
  type PlannedPlate,
  type PlannedVoice,
  type Shown,
  type ShownGrow,
  type ShownLine,
  type ShownSayAfter,
  type ShownSpeak,
  type Told,
  type Turned,
  type Visit,
} from "./visit.ts";

/**
 * A move of an earlier moment, such as a second tap or one from another tab, gives back the very same record.
 */
export function afterMove(record: TalkRecord, move: Move, day: Day): TalkRecord {
  const { visit } = record;
  if (visit === null || move.at !== visit.at) return record;
  const stage: Stage = { record, visit, day };
  const next = moved(stage, move);
  return next === undefined ? record : withDay(next).record;
}

/** In "Hear it all once more" the Learner tapped a word of this line. */
export function afterMissedInTalk(record: TalkRecord, line: LineId, day: Day): TalkRecord {
  return withFact(record, { kind: "line", line, result: "unsure" }, day);
}

export function begin(record: TalkRecord, visit: Visit, day: Day): TalkRecord {
  return withDay(goOn({ record: withTurnLeft(record), visit, day })).record;
}

interface Stage {
  readonly record: TalkRecord;
  readonly visit: Visit;
  readonly day: Day;
}

function withTurnLeft(record: TalkRecord): TalkRecord {
  const { visit } = record;
  if (visit === null) return record;
  const stage = withMyDay({ record, visit, day: visit.plannedOn });
  return visit.now.kind === "line" ? settled(stage, visit.now).record : stage.record;
}

function moved(stage: Stage, move: Move): Stage | undefined {
  const { now } = stage.visit;
  switch (now.kind) {
    case "story":
      return does(move, "go-on") ? goOn(stage) : undefined;
    case "grow":
    case "say-after":
    case "speak":
      return does(move, "change") ? afterChange(stage) : afterSpeaking(stage, now, move);
    case "line":
      if (does(move, "go-on")) return goOn(settled(stage, now));
      if (does(move, "tell-after-all")) return tellAfterAll(stage, now.state);
      return "word" in move ? afterMissedWord(stage, now, move.word) : undefined;
    case "choice": {
      const option = now.choice.options.find((_, index) => does(move, pick(index)));
      if (option === undefined) return undefined;
      const { id } = now.choice;
      return goOn(id === null ? stage : keep(stage, id, answerOf(option)), option.after);
    }
    case "your-day":
      return afterYourDay(stage, now.day, move);
    case "done":
      return undefined;
  }
}

function does(move: Move, what: Does): boolean {
  return "does" in move && move.does === what;
}

function afterSpeaking(
  stage: Stage,
  now: ShownGrow | ShownSayAfter | ShownSpeak,
  move: Move,
): Stage | undefined {
  if (now.kind === "speak") {
    const { state } = now;
    const help = helpAfter(state);
    if (does(move, `help-${help}`) && state.help !== "whole") {
      return { ...stage, visit: { ...stage.visit, now: { ...now, state: { ...state, help } } } };
    }
    if (does(move, "let-pass") && state.check.belief !== null) {
      return afterCheck(stage, afterTurn(state, "nodded"));
    }
  }
  const { isSilent } = stage.visit;
  const isLongEnough = "ms" in move && move.ms >= leastTime(stage.visit, now);
  if (!isLongEnough && !does(move, "cannot-talk")) {
    if (!("ms" in move)) return undefined;
    if (!now.isSecondTry) return show(stage, { ...now, isSecondTry: true });
  }
  const turned: Turned = isLongEnough || isSilent ? "said" : "unsaid";
  if (now.kind === "say-after") {
    const { line, counts } = now;
    if (line === null) return goOn(stage);
    const isSaid = turned === "said";
    const next = isSaid ? withLastTurn(stage, line) : stage;
    return goOn(counts ? noteLine(next, line, isSaid ? "unsure" : "unsaid") : next);
  }
  const { street } = stage.record;
  const line = now.kind === "grow" ? now.grow.line : now.state.check.line;
  const isSaid = turned === "said";
  const spoken = isSaid
    ? withLastTurn(withStreet(stage, { ...street, lastLine: line }), line)
    : stage;
  return now.kind === "grow"
    ? afterGrowing(spoken, now.grow, turned)
    : afterCheck(spoken, afterTurn(now.state, turned));
}

function withLastTurn(stage: Stage, line: LineId): Stage {
  const { visit } = stage;
  const next = { ...stage, visit: { ...visit, lastTurn: { to: visit.to, line } } };
  return withMet(next, line);
}

function withMet(stage: Stage, line: LineId): Stage {
  const { street } = stage.record;
  if (street.met.includes(line)) return stage;
  return withStreet(stage, { ...street, met: [...street.met, line] });
}

function leastTime(
  { leastTimes, voice }: Visit,
  now: ShownGrow | ShownSayAfter | ShownSpeak,
): number {
  const line =
    now.kind === "say-after"
      ? now.line
      : now.kind === "grow"
        ? now.grow.line
        : now.state.check.line;
  return line === null ? 0 : (leastTimes[clipKey({ line, voice })] ?? 0);
}

function afterCheck(stage: Stage, state: CheckState): Stage {
  const { belief } = state.check;
  const goesOnAtOnce =
    state.turned === "nodded" && (belief?.isRight === true || (belief?.afterNod ?? null) !== null);
  const turn = { state, day: stage.day };
  if (goesOnAtOnce) return goOn(settled(stage, turn), belief?.afterNod ?? []);
  const served = servedAfter(state);
  const told: readonly Told[] = served === null ? [] : [sentence(stage, served.tells)];
  const go = served === null ? null : startingLarge(textOf(stage, served.go));
  const next = withMyDay(stage);
  return show({ ...next, visit: { ...next.visit, told } }, { kind: "line", ...turn, go });
}

function settled(stage: Stage, { state, day }: Pick<ShownLine, "state" | "day">): Stage {
  const { visit } = stage;
  const { line } = state.check;
  const isFromMemory = visit.isFromMemory && state.help === "none";
  return note(
    { ...stage, visit: { ...visit, isFromMemory } },
    { kind: "line", line, result: resultOf(state, visit.isSilent) },
    day,
  );
}

function tellAfterAll(stage: Stage, state: CheckState): Stage | undefined {
  if (state.turned !== "nodded" || state.check.belief?.isNear !== true) return undefined;
  return show(
    { ...stage, visit: { ...stage.visit, told: state.told } },
    { kind: "speak", state: { ...state, turned: "not-yet" }, isSecondTry: false },
  );
}

function afterGrowing(stage: Stage, { line, again, check }: Grow, turned: Turned): Stage {
  const { street } = stage.record;
  const isToday = street.today.day === stage.day;
  const lines = [
    ...(isToday ? street.today.lines.filter((one) => one.line !== line) : []),
    { line, returns: 0 },
  ];
  const grown = withMyDay(withStreet(stage, { ...street, today: { day: stage.day, lines } }));
  const { visit } = grown;
  const newLeft = visit.newLeft - 1;
  return show(
    { ...grown, visit: { ...visit, told: [], newLeft, again: [...visit.again, { line, again }] } },
    { kind: "line", state: newLineState(check, turned), day: stage.day, go: null },
  );
}

function afterMissedWord(stage: Stage, { state, day }: ShownLine, word: number): Stage | undefined {
  if (!Number.isInteger(word) || word < 0) return undefined;
  const noted = settled(stage, { state: { ...state, missedWord: word }, day });
  return show(
    { ...noted, visit: { ...noted.visit, told: [] } },
    { ...sayAfter(state.check.line, null), missedWord: word },
  );
}

function afterYourDay(stage: Stage, day: PlannedDay, move: Move): Stage | undefined {
  if ("words" in move) {
    const words = move.words.trim().replaceAll(/\s+/g, " ").slice(0, mostLettersOfOwnWord).trim();
    if (day.pictures.length === 0) return undefined;
    if (words === "") return goOn(forgetAnswer(stage, day.id), day.after);
    const ownWord: readonly Planned[] = [{ is: "own-word", words }, ...day.after];
    return tellDay(stage, day, { id: ownWordId, words }, ownWord);
  }
  if (does(move, "dont-say")) return goOn(forgetAnswer(stage, day.id), day.after);
  if (day.notThisTime !== null && does(move, "not-this-time")) {
    return goOn(forgetAnswer(stage, day.id), day.notThisTime);
  }
  for (const [index, one] of [...day.pictures, ...day.sentences].entries()) {
    const kind = one.kinds.find((_, at) => does(move, pick(index, at)));
    if (kind === undefined && !does(move, pick(index))) continue;
    const option = kind ?? one;
    const isPicture = index < day.pictures.length;
    const answer = { ...answerOf(option), ...(isPicture && { picture: one.id }) };
    return tellDay(stage, day, answer, [...option.after, ...(isPicture ? day.after : [])]);
  }
  return undefined;
}

function tellDay(stage: Stage, day: PlannedDay, answer: Answer, after: readonly Planned[]): Stage {
  const { visit, record } = stage;
  const next = goOn(keep(stage, day.id, answer), after);
  const chosen: Chosen = {
    day,
    on: stage.day,
    told: visit.told,
    answer,
    said: visit.said,
    newLeft: visit.newLeft,
    oldLeft: visit.oldLeft,
    partsLeft: visit.rest.length,
    before: record.street.answers[day.id] ?? null,
  };
  const told = { ...next, visit: { ...next.visit, chosen } };
  return ["grow", "say-after", "speak"].includes(next.visit.now.kind) ? told : withMyDay(told);
}

function withMyDay(stage: Stage): Stage {
  const { chosen, evening } = stage.visit;
  if (chosen === null) return stage;
  const question = chosen.told.findLast((one) => one.is === "voice");
  return note(
    { ...stage, visit: { ...stage.visit, chosen: null } },
    {
      kind: "my-day",
      questionId: chosen.day.id,
      answer: chosen.answer,
      ...(question !== undefined && {
        questionLine: question.clip.line,
        askedBy: question.who.name,
      }),
      ...(evening !== null && { evening }),
    },
    chosen.on,
  );
}

function afterChange(stage: Stage): Stage | undefined {
  const { visit, record } = stage;
  if (visit.chosen === null) return undefined;
  const { day, partsLeft, before, told, said, newLeft, oldLeft } = visit.chosen;
  const answers = Object.fromEntries(
    Object.entries({ ...record.street.answers, [day.id]: before }).flatMap(([id, kept]) =>
      kept === null ? [] : [[id, kept] as const],
    ),
  );
  const rest = visit.rest.slice(visit.rest.length - partsLeft);
  return show(
    {
      ...stage,
      record: { ...record, street: { ...record.street, answers } },
      visit: { ...visit, told, said, newLeft, oldLeft, rest, chosen: null },
    },
    { kind: "your-day", day },
  );
}

function answerOf({ id, words, line }: PlannedOption): Answer {
  return { id, ...(words !== null && { words }), ...(line !== null && { line }) };
}

function keep(stage: Stage, id: string, answer: Answer): Stage {
  const { street } = stage.record;
  const before = street.answers[id];
  const isSame = before?.id === answer.id && before.words === answer.words;
  const kept = { ...answer, times: isSame ? before.times + 1 : 1 };
  return withStreet(stage, { ...street, answers: { ...street.answers, [id]: kept } });
}

function forgetAnswer(stage: Stage, id: string): Stage {
  const { street } = stage.record;
  const answers = Object.fromEntries(Object.entries(street.answers).filter(([one]) => one !== id));
  return withStreet(stage, { ...street, answers });
}

function goOn(from: Stage, first: readonly Planned[] = []): Stage {
  const stage = withMyDay(from);
  const { visit } = stage;
  let now = withNext({ ...stage, visit: { ...visit, told: [], held: null } }, first);
  for (;;) {
    const [part, ...later] = now.visit.rest;
    const hasTold = now.visit.told.length > 0;
    if (part === undefined) {
      return show(now, hasTold ? plainStory : { kind: "done", done: null });
    }
    const [turn, ...turns] = part.turns;
    if (turn === undefined) {
      now = { ...now, visit: { ...now.visit, rest: later } };
      continue;
    }
    if (hasTold && (part.beat !== now.visit.beat || needsNewScreen(now.visit, turn))) {
      return show(now, plainStory);
    }
    const rest = [{ ...part, turns }, ...later];
    const isBegun = part.beat === "big-talk" && now.visit.beat !== "big-talk";
    const isFromMemory = isBegun || now.visit.isFromMemory;
    const played = play(
      { ...now, visit: { ...now.visit, rest, beat: part.beat, isFromMemory } },
      turn,
    );
    if (played.isShown) return played.stage;
    now = played.stage;
  }
}

function needsNewScreen({ place, told }: Visit, turn: Planned): boolean {
  switch (turn.is) {
    case "place":
      return turn.place !== place;
    case "voice":
      return told.some((one) => "who" in one && one.who.id !== turn.who.id);
    case "story":
    case "words":
      return told.filter((one) => one.is === "sentence").length >= mostSentences;
    case "plate":
    case "open":
      return true;
    default:
      return false;
  }
}

interface Played {
  readonly stage: Stage;
  readonly isShown: boolean;
}

function play(stage: Stage, turn: Planned): Played {
  const { visit, record } = stage;
  const { answers } = record.street;
  const shown = (now: Shown, on: Stage = stage): Played => ({
    stage: show(on, now),
    isShown: true,
  });
  const quiet = (next: Stage): Played => ({ stage: next, isShown: false });
  const tell = (one: Told): Played =>
    quiet({ ...stage, visit: { ...visit, told: [...visit.told, one] } });
  switch (turn.is) {
    case "place":
      return quiet({ ...stage, visit: { ...visit, place: turn.place, to: null } });
    case "story":
      return tell({ is: "sentence", text: turn.text, isNote: turn.isNote });
    case "words":
      return tell(sentence(stage, turn.parts));
    case "voice": {
      const own = turn.asked === null ? undefined : answers[turn.asked];
      if (own?.id === ownWordId && own.words !== undefined) {
        return tell({ is: "own-word", who: turn.who, words: own.words });
      }
      const isLost =
        turn.asked !== null && turn.instead !== null && !isRecorded(stage, turn.asked, turn.voice);
      return isLost
        ? tell({ is: "sentence", text: turn.instead, isNote: false })
        : quiet(withVoice(stage, turn));
    }
    case "go":
      return visit.told.length === 0 ? quiet(stage) : shown({ kind: "story", go: turn.words });
    case "line":
      return {
        stage: playLine({ ...stage, visit: { ...visit, to: turn.to, asks: turn.asks } }, turn),
        isShown: true,
      };
    case "plate":
      return quiet(withPlate(stage, turn));
    case "choice":
      return shown({ kind: "choice", choice: turn });
    case "day":
      return shown({ kind: "your-day", day: turn });
    case "ways": {
      const { id = "unknown", picture = "unknown" } = answers[turn.choice] ?? {};
      const way = turn.ways[id] ?? turn.ways[picture] ?? turn.ways["unknown"] ?? [];
      return quiet(withNext(stage, way));
    }
    case "exchange": {
      const isOut = turn.needs === "new-place" ? visit.newLeft <= 0 : visit.oldLeft <= 0;
      return quiet(isOut || visit.said.includes(turn.line) ? stage : withNext(stage, turn.turns));
    }
    case "own-word":
      return shown(sayAfter(null, turn.words));
    case "misheard":
      return quiet(noteLine(stage, turn.line, "unsure"));
    case "held": {
      const { evening, isFromMemory } = visit;
      const held = note(stage, {
        kind: "big-talk",
        talk: turn.talk,
        isFromMemory,
        ...(evening !== null && { evening }),
      });
      return quiet({ ...held, visit: { ...held.visit, held: turn.talk } });
    }
    case "mark": {
      const { street } = record;
      const marks = { ...street.shown, [turn.key]: street.visits };
      return quiet(withStreet(stage, { ...street, shown: marks }));
    }
    case "errand":
      return quiet(withStreet(stage, { ...record.street, errand: turn.id }));
    case "once-more": {
      const next = visit.again.find(({ line }) => line !== visit.said.at(-1));
      if (next === undefined) return quiet(stage);
      const again = visit.again.filter((one) => one !== next);
      return quiet(withNext({ ...stage, visit: { ...visit, again } }, next.again));
    }
    case "open":
      return shown({ kind: "done", done: turn.done }, finish(stage, turn.open));
  }
}

function withVoice(stage: Stage, turn: PlannedVoice): Stage {
  const { visit, record } = stage;
  const { street } = record;
  const line = lineOfVoice(stage, turn);
  const isMet = street.met.includes(line);
  const voice: Told = {
    is: "voice",
    who: turn.who,
    clip: { line, voice: turn.voice },
    showsMeaning: turn.english === "open" || (turn.english === "when-new" && !isMet),
    isAgain: turn.isAgain,
  };
  return withMet({ ...stage, visit: { ...visit, told: [...visit.told, voice] } }, line);
}

function withPlate(stage: Stage, turn: PlannedPlate): Stage {
  const { visit, record } = stage;
  const line = record.street.answers[turn.asked]?.line;
  const served = line === undefined ? undefined : turn.served[line];
  if (line === undefined || served === undefined) return stage;
  const clip = { line: turn.isRight ? line : served.line, voice: turn.voice };
  const belief = {
    who: turn.who,
    clip,
    believes: turn.believes,
    isNear: true,
    isRight: turn.isRight,
    word: turn.isRight ? null : (served.word ?? null),
    softNo: null,
    spoke: turn.spoke,
    nodded: turn.nodded,
    afterNod: null,
  };
  const use: Check = {
    use: "check",
    line,
    asked: null,
    steps: served.steps,
    showsMeaning: false,
    why: null,
    belief,
  };
  return withNext({ ...stage, visit: { ...visit, servedWord: served.word ?? null } }, [
    voiceOfBelief(belief),
    ...turn.situation.map((text) => ({ is: "story", text, isNote: false }) as const),
    { is: "line", use, to: turn.who, asks: null },
  ]);
}

function playLine(stage: Stage, { use: planned }: PlannedLine): Stage {
  const { visit, record } = stage;
  const own = "asked" in planned && planned.asked !== null && record.street.answers[planned.asked];
  if (own && own.line === undefined && own.words !== undefined) {
    return show(stage, sayAfter(null, own.words));
  }
  const use = useNow(stage, planned);
  const { line } = use;
  const isBack = visit.said.includes(line);
  const said = isBack ? visit.said : [...visit.said, line];
  const next = { ...stage, visit: { ...visit, said } };
  const hasGrown = record.street.today.lines.some((one) => one.line === line);
  if (isBack && (use.use === "check" || hasGrown)) {
    const again = visit.again.filter((one) => one.line !== line);
    return playCheck({ ...next, visit: { ...next.visit, again } }, checkIn(use, line));
  }
  if (use.use === "grow" && (visit.newLeft > 0 || use.isNeeded)) {
    return show(next, { kind: "grow", grow: use, isSecondTry: false });
  }
  if (use.use === "check" && visit.oldLeft > 0) {
    return playCheck({ ...next, visit: { ...next.visit, oldLeft: visit.oldLeft - 1 } }, use);
  }
  return show(next, { ...sayAfter(line, null), counts: use.use === "say-after" && use.counts });
}

function useNow(stage: Stage, use: LineUse): LineUse {
  if (use.use === "grow" || use.asked === null) return use;
  return { ...use, line: lineOfVoice(stage, { ...use, voice: stage.visit.voice }) };
}

function checkIn(use: LineUse, line: LineId): Check {
  switch (use.use) {
    case "check":
      return use;
    case "grow":
      return use.check;
    case "say-after":
      return {
        use: "check",
        line,
        asked: null,
        steps: 0,
        showsMeaning: true,
        why: null,
        belief: null,
      };
  }
}

function isRecorded({ record, visit }: Stage, asked: string, voice: Voice): boolean {
  const line = record.street.answers[asked]?.line;
  return line !== undefined && visit.leastTimes[clipKey({ line, voice })] !== undefined;
}

function playCheck(stage: Stage, check: Check): Stage {
  const { street } = stage.record;
  const lines = street.today.lines.map((one) =>
    one.line === check.line ? { ...one, returns: one.returns + 1 } : one,
  );
  const next = withStreet(stage, { ...street, today: { ...street.today, lines } });
  return show(next, startCheck(check, stage.visit.told));
}

function lineOfVoice(
  { record, visit }: Stage,
  { asked, line, voice }: Pick<PlannedVoice, "asked" | "line" | "voice">,
): LineId {
  const own = asked === null ? undefined : record.street.answers[asked]?.line;
  const isPlayable =
    own !== undefined && visit.leastTimes[clipKey({ line: own, voice })] !== undefined;
  return isPlayable ? own : line;
}

function sayAfter(line: LineId | null, ownWord: string | null): ShownSayAfter {
  return {
    kind: "say-after",
    line,
    ownWord,
    missedWord: null,
    counts: false,
    isSecondTry: false,
  };
}

function sentence(stage: Stage, parts: readonly (string | WordOf)[]): Told {
  return { is: "sentence", text: textOf(stage, parts), isNote: false };
}

function textOf({ record, visit }: Stage, parts: readonly (string | WordOf)[]): string {
  const { answers } = record.street;
  const wordOf = ({ asked, or }: WordOf) =>
    asked === "served" ? (visit.servedWord ?? or) : (answers[asked]?.words ?? or);
  return parts.map((part) => (typeof part === "string" ? part : wordOf(part))).join("");
}

function startingLarge(text: string): string {
  return `${text.slice(0, 1).toUpperCase()}${text.slice(1)}`;
}

function finish(stage: Stage, open: Open | null): Stage {
  const { visit, record } = stage;
  const { street } = record;
  const isEvening = visit.evening !== null;
  const done = withStreet(stage, {
    ...street,
    open,
    visits: street.visits + 1,
    doneOn: isEvening ? visit.plannedOn : street.doneOn,
    between: visit.between ?? street.between,
  });
  return visit.evening !== null && visit.tellsStory
    ? note(done, { kind: "evening", evening: visit.evening })
    : done;
}

function show(stage: Stage, now: Shown): Stage {
  const { visit, record } = stage;
  const count = record.count + 1;
  const afterChoice =
    now.kind === "choice" ? stepsInAnyCase(now.choice.options.map(({ after }) => after)) : 0;
  const step = Math.max(visit.step, visit.steps - stepsIn(visit.rest) - afterChoice);
  return { ...stage, record: { ...record, count }, visit: { ...visit, at: count, now, step } };
}

function noteLine(stage: Stage, line: LineId, result: CheckResult): Stage {
  return note(stage, { kind: "line", line, result });
}

type NewFact = Fact extends infer One
  ? One extends Fact
    ? Omit<One, "id" | "day">
    : never
  : never;

function note(stage: Stage, fact: NewFact, day: Day = stage.day): Stage {
  return { ...stage, record: withFact(stage.record, fact, day) };
}

function withFact(record: TalkRecord, fact: NewFact, day: Day): TalkRecord {
  const count = record.count + 1;
  return { ...record, count, owed: [...record.owed, { ...fact, id: count, day }] };
}

function withNext(stage: Stage, first: readonly Planned[]): Stage {
  if (first.length === 0) return stage;
  const { visit } = stage;
  return {
    ...stage,
    visit: {
      ...visit,
      rest: [{ beat: visit.beat, turns: first }, ...visit.rest],
    },
  };
}

function withStreet(stage: Stage, street: TalkRecord["street"]): Stage {
  return { ...stage, record: { ...stage.record, street } };
}

function withDay({ record, visit, day }: Stage): Stage {
  const { street } = record;
  const lastDay = street.lastDay === null || day > street.lastDay ? day : street.lastDay;
  const whole: TalkRecord = { ...record, visit, street: { ...street, lastDay } };
  return { record: whole, visit, day };
}

const plainStory: Shown = { kind: "story", go: null };

const mostSentences = 4;

const ownWordId = "own";
