import type { CheckResult, Day } from "@streetthai/progress";
import {
  afterTurn,
  canLetPass,
  helpAfter,
  linesToChoose,
  linesToTake,
  newLineState,
  resultOf,
  servedAfter,
  startCheck,
} from "./checks.ts";
import { servedTurns, story, toSetRight, voiceOfBelief } from "./compile.ts";
import type { Answer, LineId } from "./lines.ts";
import { mostLettersOfOwnWord, pick, type Does, type Move } from "./moment.ts";
import { startingLarge } from "./letters.ts";
import type { Look, PersonId } from "./people.ts";
import { withFact, type NewFact, type TalkRecord } from "./record.ts";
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
  type PlannedAfterAll,
  type PlannedDay,
  type PlannedLine,
  type PlannedOption,
  type PlannedPlace,
  type PlannedPlate,
  type PlannedRemember,
  type PlannedVoice,
  type RightLines,
  type Shown,
  type ShownGrow,
  type ShownLine,
  type ShownSayAfter,
  type ShownSpeak,
  type StreetMemory,
  type Told,
  type ToldSentence,
  type ToldVoice,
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
    if (state.help !== "whole" && state.help !== "read") {
      const given = ([help, "read"] as const).find((one) => does(move, `help-${one}`));
      if (given !== undefined) {
        const { asksHelped } = stage.visit;
        const shown = { ...now, state: { ...state, help: given } };
        return { ...stage, visit: { ...stage.visit, asks: asksHelped, now: shown } };
      }
    }
    const taken = linesToTake(state)?.lines.find((_, index) => does(move, pick(index)));
    if (taken !== undefined) return takeLine(stage, now, taken);
    if (does(move, "let-pass") && canLetPass(state)) {
      return afterCheck(stage, afterTurn(state, "nodded"));
    }
  }
  const { isSilent } = stage.visit;
  const chosen =
    now.kind === "speak"
      ? linesToChoose(now.state)?.find((one) => does(move, one.does))?.does
      : undefined;
  const isLongEnough = "ms" in move && move.ms >= leastTime(stage.visit, now);
  if (!isLongEnough && chosen === undefined && !does(move, "cannot-talk")) {
    if (!("ms" in move)) return undefined;
    if (!now.isSecondTry) return show(stage, { ...now, isSecondTry: true });
  }
  const hasChosen = chosen !== undefined;
  const turned: Turned = isLongEnough || isSilent || hasChosen ? "said" : "unsaid";
  if (now.kind === "say-after") {
    const { line, counts, means } = now;
    if (line === null) return goOn(stage);
    const isSaid = turned === "said";
    const next = isSaid ? withLastTurn(stage, { line, means }) : stage;
    return goOn(counts ? noteLine(next, line, isSaid ? "unsure" : "unsaid") : next);
  }
  const { street } = stage.record;
  const { line, means } = now.kind === "grow" ? now.grow.check : now.state.check;
  const isSaid = turned === "said";
  const spoken = isSaid
    ? withLastTurn(withStreet(stage, { ...street, lastLine: line }), { line, means })
    : stage;
  if (now.kind === "grow") return afterGrowing(spoken, now.grow, turned);
  const state = afterTurn(now.state, turned);
  return afterCheck(spoken, chosen === "take-other" ? { ...state, tookOther: true } : state);
}

function takeLine(
  stage: Stage,
  now: ShownSpeak,
  { id, line }: RightLines["lines"][number],
): Stage | undefined {
  const { visit } = stage;
  const { check } = now.state;
  if (check.either === null) return undefined;
  const { question } = check.either;
  const answer = { id, line };
  const asked = visit.told.findLast((one) => one.is === "voice");
  const said = [...visit.said.filter((one) => one !== check.line), line];
  const { other: _, ...alone } = check;
  const state = { ...now.state, check: { ...alone, line, either: null } };
  return show(
    myDay(keep({ ...stage, visit: { ...visit, said } }, question, answer), {
      questionId: question,
      answer,
      asked,
      on: stage.day,
    }),
    { ...now, state },
  );
}

function withLastTurn(stage: Stage, { line, means }: Pick<Check, "line" | "means">): Stage {
  const { visit } = stage;
  const lastTurn = { to: visit.to, line, ...(means !== null && { means }) };
  const next = { ...stage, visit: { ...visit, lastTurn } };
  return withMet(withMoreOfDay(next, line), line);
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
  if (state.turned === "nodded" && belief?.tellsAfterAll === true && !belief.isRight) {
    const afterAll: PlannedAfterAll = { is: "after-all", state, to: stage.visit.to };
    return goOn(stage, [...(belief.afterNod ?? []), afterAll]);
  }
  const goesOnAtOnce =
    state.turned === "nodded" && (belief?.isRight === true || (belief?.afterNod ?? null) !== null);
  const turn = { state, day: stage.day };
  if (goesOnAtOnce) return goOn(settled(stage, turn), belief?.afterNod ?? []);
  const served = servedAfter(state);
  const told = served === null ? [] : served.tells.map((parts) => sentence(stage, parts));
  const go = served === null ? null : startingLarge(textOf(stage, served.go));
  const next = withMyDay(stage);
  return show({ ...next, visit: { ...next.visit, told } }, { kind: "line", ...turn, go });
}

function settled(stage: Stage, { state, day }: Pick<ShownLine, "state" | "day">): Stage {
  const { visit } = stage;
  const { line } = state.check;
  const isFromMemory = visit.isFromMemory && state.help === "none" && !state.tookOther;
  return note(
    { ...stage, visit: { ...visit, isFromMemory } },
    { kind: "line", line, result: resultOf(state, visit.isSilent) },
    day,
  );
}

function tellAfterAll(stage: Stage, state: CheckState): Stage | undefined {
  if (state.turned !== "nodded" || state.check.belief?.isNear !== true) return undefined;
  return askOnceMore(stage, state);
}

function askOnceMore(stage: Stage, state: CheckState): Stage {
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
  const { visit } = noted;
  return show(
    { ...noted, visit: { ...visit, told: [], asks: visit.asksHelped } },
    { ...sayAfter(state.check.line, null), missedWord: word, means: state.check.means },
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
  const next = goOn(day.isPrivate ? stage : keep(stage, day.id, answer), after);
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
  const { chosen } = stage.visit;
  if (chosen === null) return stage;
  const isTold = !chosen.day.isPrivate;
  const next = {
    ...stage,
    visit: { ...stage.visit, chosen: null, toldDay: isTold ? chosen : null },
  };
  return isTold ? myDay(next, toldIn(chosen)) : next;
}

function withMoreOfDay(stage: Stage, line: LineId): Stage {
  const { toldDay = null } = stage.visit;
  if (toldDay === null || toldDay.answer.line === line) return stage;
  const next = { ...stage, visit: { ...stage.visit, toldDay: null } };
  return myDay(next, { ...toldIn(toldDay), more: line });
}

function toldIn({ day, answer, on, told }: Chosen): ToldOfDay {
  return { questionId: day.id, answer, on, asked: told.findLast((one) => one.is === "voice") };
}

interface ToldOfDay {
  readonly questionId: string;
  readonly answer: Answer;
  readonly asked: ToldVoice | undefined;
  readonly on: Day;
  readonly more?: LineId;
}

function myDay(stage: Stage, { questionId, answer, asked, on, more }: ToldOfDay): Stage {
  const { evening } = stage.visit;
  return note(
    stage,
    {
      kind: "my-day",
      questionId,
      answer,
      ...(asked !== undefined && { questionLine: asked.clip.line, askedBy: asked.who.name }),
      ...(more !== undefined && { more }),
      ...(evening !== null && { evening }),
    },
    on,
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

function answerOf({ id, words, line, means }: PlannedOption): Answer {
  return {
    id,
    ...(words !== null && { words }),
    ...(line !== null && { line }),
    ...(means !== null && { means }),
  };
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
    now = withoutDayThatIsOver(now);
    const [part, ...later] = now.visit.rest;
    const hasTold = now.visit.told.length > 0;
    if (part === undefined) {
      return hasTold ? showStory(now) : show(now, { kind: "done", done: null });
    }
    const [turn, ...turns] = part.turns;
    if (turn === undefined) {
      now = { ...now, visit: { ...now.visit, rest: later } };
      continue;
    }
    if (hasTold && (part.beat !== now.visit.beat || needsNewScreen(now.visit, turn))) {
      return showStory(now);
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

/** Nobody answers on a page without a word of story. */
function showStory(stage: Stage, shown: Shown = plainStory): Stage {
  const { visit } = stage;
  const voice = visit.told.findLast((one) => one.is === "voice");
  const isTold = visit.told.some((one) => one.is !== "voice");
  if (voice === undefined || isTold) return show(stage, shown);
  const { id, name } = voice.who;
  const isOnThePhone = visit.place === "traffic" && id !== "driver";
  const text = `${name} ${isOnThePhone ? "hangs up" : "nods"}.`;
  const told: readonly Told[] = [...visit.told, { is: "sentence", text, isNote: false }];
  return show({ ...stage, visit: { ...visit, told } }, shown);
}

function needsNewScreen(visit: Visit, turn: Planned): boolean {
  const { place, told } = visit;
  switch (turn.is) {
    case "place":
      return turn.place !== place || !looksTheSame(lookAt(turn, visit), visit);
    case "voice":
      return told.some((one) => "who" in one && one.who.id !== turn.who.id);
    case "story":
    case "words":
      return told.filter((one) => one.is === "sentence").length >= mostSentences;
    case "exchange": {
      const who = personIn(turn.turns);
      return who !== undefined && told.some((one) => "who" in one && one.who.id !== who);
    }
    case "plate":
    case "open":
      return true;
    default:
      return false;
  }
}

function lookAt({ place, look }: PlannedPlace, visit: Visit): Look {
  if (look !== null) return look;
  const { things, isEvening } = visit;
  return place === visit.place ? { things, isEvening } : { things: [], isEvening: false };
}

function looksTheSame(one: Look, other: Look): boolean {
  return one.isEvening === other.isEvening && one.things.join() === other.things.join();
}

function personIn(turns: readonly Planned[]): PersonId | undefined {
  for (const turn of turns) {
    if (turn.is === "voice") return turn.who.id;
    if (turn.is === "line") return turn.to?.id;
  }
  return undefined;
}

function withoutDayThatIsOver(stage: Stage): Stage {
  const { rest, toldDay = null } = stage.visit;
  return toldDay === null || rest.length > toldDay.partsLeft
    ? stage
    : { ...stage, visit: { ...stage.visit, toldDay: null } };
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
    case "place": {
      const look = lookAt(turn, visit);
      return quiet({ ...stage, visit: { ...visit, ...look, place: turn.place, to: null } });
    }
    case "story":
      return tell(turn.sentence);
    case "words":
      return tell({
        ...sentence(stage, turn.parts),
        ...(turn.isLarge && { isLarge: true }),
        ...(turn.brief !== undefined && { brief: textOf(stage, turn.brief) }),
      });
    case "voice": {
      const own = turn.asked === null ? undefined : answers[turn.asked];
      if (own?.id === ownWordId && own.words !== undefined) {
        const word: Told = { is: "own-word", who: turn.who, words: own.words };
        return quiet({
          ...stage,
          visit: { ...visit, to: turn.who, told: [...visit.told, word] },
        });
      }
      const isLost =
        turn.asked !== null && turn.instead !== null && ownLineIn(stage, turn) === undefined;
      return isLost
        ? tell({ is: "sentence", text: turn.instead, isNote: false })
        : quiet(withVoice(stage, turn));
    }
    case "go":
      return visit.told.length === 0
        ? quiet(stage)
        : {
            stage: showStory(stage, {
              kind: "story",
              go: startingLarge(textOf(stage, turn.words)),
            }),
            isShown: true,
          };
    case "line":
      return {
        stage: withHeading(playLine({ ...stage, visit: { ...visit, to: turn.to } }, turn), turn),
        isShown: true,
      };
    case "after-all": {
      const { to, state } = turn;
      return { stage: askOnceMore({ ...stage, visit: { ...visit, to } }, state), isShown: true };
    }
    case "plate":
      return quiet(withPlate(stage, turn));
    case "choice":
      return shown({ kind: "choice", choice: turn });
    case "day":
      return shown({ kind: "your-day", day: turn });
    case "ways": {
      const own = answers[turn.choice];
      const known =
        own && (turn.ways[own.id] ?? turn.ways[own.picture ?? ""] ?? turn.ways["other"]);
      return quiet(withNext(stage, known ?? turn.ways["unknown"] ?? []));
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
    case "remember":
      return quiet(remembering(stage, turn));
    case "closing":
      return quiet({ ...stage, visit: { ...visit, closing: turn.text } });
    case "errand":
      return quiet(withStreet(stage, { ...record.street, errand: turn.id }));
    case "once-more": {
      const next = visit.again.find(({ line }) => line !== visit.said.at(-1));
      if (next === undefined) return quiet(stage);
      const again = visit.again.filter((one) => one !== next);
      return quiet(withNext({ ...stage, visit: { ...visit, again } }, next.again));
    }
    case "open":
      return shown({ kind: "done", done: visit.closing ?? turn.done }, finish(stage, turn.open));
  }
}

function withVoice(stage: Stage, turn: PlannedVoice): Stage {
  const { visit, record } = stage;
  const { street } = record;
  const own = ownLineIn(stage, turn);
  const line = own?.line ?? turn.line;
  const means = own?.means ?? turn.means;
  const isMet = street.met.includes(line);
  const voice: Told = {
    is: "voice",
    who: turn.who,
    clip: { line, voice: turn.voice },
    showsMeaning: turn.english === "open" || (turn.english === "when-new" && !isMet),
    isAgain: turn.isAgain,
    ...(means !== null && { means }),
    ...(turn.isToFamily && { isToFamily: true }),
  };
  const told = [...visit.told, voice];
  return withMet({ ...stage, visit: { ...visit, to: turn.who, told } }, line);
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
    tellsAfterAll: false,
  };
  const use: Check = {
    use: "check",
    line,
    asked: null,
    steps: served.steps,
    showsMeaning: false,
    why: null,
    belief,
    means: null,
    either: null,
    ...(served.other !== undefined && { other: served.other }),
  };
  return withNext({ ...stage, visit: { ...visit, servedWord: served.word ?? null } }, [
    ...(turn.remembers === null ? [] : [turn.remembers]),
    voiceOfBelief(belief),
    ...turn.situation.map((text) => story(text)),
    {
      is: "line",
      use,
      to: turn.who,
      ...toSetRight(turn.who),
    },
  ]);
}

function remembering(stage: Stage, { choice, option }: PlannedRemember): Stage {
  return keep(stage, choice, { id: option });
}

function withHeading(stage: Stage, { asks, asksNew, asksHelped }: PlannedLine): Stage {
  const { visit } = stage;
  const { now } = visit;
  const isOwnWord = now.kind === "say-after" && now.ownWord !== null;
  const isHeard = now.kind === "grow" || now.kind === "say-after";
  const shown = isOwnWord ? asksHelped : isHeard ? asksNew : asks;
  return { ...stage, visit: { ...visit, asks: shown, asksHelped } };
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
  const belief = use.use === "grow" ? use.check.belief : null;
  const served = belief === null ? next : withNext(next, servedTurns(belief));
  if (use.use === "grow" && (visit.newLeft > 0 || use.isNeeded)) {
    return show(served, { kind: "grow", grow: use, isSecondTry: false });
  }
  if (use.use === "check" && visit.oldLeft > 0) {
    return playCheck({ ...next, visit: { ...next.visit, oldLeft: visit.oldLeft - 1 } }, use);
  }
  const means = use.use === "grow" ? use.check.means : use.means;
  const counts = use.use === "say-after" && use.counts;
  return show(served, { ...sayAfter(line, null), counts, means });
}

function useNow(stage: Stage, use: LineUse): LineUse {
  if (use.use === "grow" || use.asked === null) return use;
  const own = ownLineIn(stage, { asked: use.asked, voice: stage.visit.voice });
  return own === undefined ? use : { ...use, ...own };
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
        means: use.means,
        either: null,
      };
  }
}

function playCheck(stage: Stage, check: Check): Stage {
  const { street } = stage.record;
  const lines = street.today.lines.map((one) =>
    one.line === check.line ? { ...one, returns: one.returns + 1 } : one,
  );
  const next = withStreet(stage, { ...street, today: { ...street.today, lines } });
  return show(next, startCheck(check, stage.visit.told));
}

interface OwnLine {
  readonly line: LineId;
  readonly means: string | null;
}

function ownLineIn(
  { record, visit }: Stage,
  { asked, voice }: Pick<PlannedVoice, "asked" | "voice">,
): OwnLine | undefined {
  const { line, means = null } = (asked === null ? undefined : record.street.answers[asked]) ?? {};
  const isPlayable = line !== undefined && visit.leastTimes[clipKey({ line, voice })] !== undefined;
  return isPlayable ? { line, means } : undefined;
}

function sayAfter(line: LineId | null, ownWord: string | null): ShownSayAfter {
  return {
    kind: "say-after",
    line,
    ownWord,
    missedWord: null,
    counts: false,
    means: null,
    isSecondTry: false,
  };
}

function sentence(stage: Stage, parts: readonly (string | WordOf)[]): ToldSentence {
  return { is: "sentence", text: textOf(stage, parts), isNote: false };
}

function textOf({ record, visit }: Stage, parts: readonly (string | WordOf)[]): string {
  const { answers } = record.street;
  const wordOf = ({ asked, or }: WordOf) =>
    asked === "served" ? (visit.servedWord ?? or) : (answers[asked]?.words ?? or);
  return parts.map((part) => (typeof part === "string" ? part : wordOf(part))).join("");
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
  const street = withStoodBeside(record.street, now);
  return {
    ...stage,
    record: { ...record, count, street },
    visit: { ...visit, at: count, now, step },
  };
}

function withStoodBeside(street: StreetMemory, now: Shown): StreetMemory {
  const other = now.kind === "speak" ? now.state.check.other : undefined;
  return other === undefined
    ? street
    : { ...street, stoodBeside: { ...street.stoodBeside, [other.line]: street.visits } };
}

function noteLine(stage: Stage, line: LineId, result: CheckResult): Stage {
  return note(stage, { kind: "line", line, result });
}

function note(stage: Stage, fact: NewFact, day: Day = stage.day): Stage {
  return { ...stage, record: withFact(stage.record, fact, day) };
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
