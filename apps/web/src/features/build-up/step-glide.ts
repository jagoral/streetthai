/** Where a word stands and how large it is. Lengths are in px of the screen part that holds the line. */
export interface WordPlace {
  readonly x: number;
  readonly y: number;
  /** The word size. */
  readonly word: number;
  /** How far its strokes lie below its top, and how high they are, as shares of the word size. */
  readonly rise: number;
  readonly high: number;
}

export interface GlideWord {
  readonly id: number;
  readonly form: number;
  readonly row: number;
  readonly place: WordPlace;
}

/** The words of one step where they come to stand. */
export type GlideStep = readonly GlideWord[];

/**
 * How a step is reached. `next`: a button. `sounding`: the same while the clip already sounds, so the new
 * word is there at once. `back`: a stroke at the top. `swipe`: a finger let go past the point of no return.
 * `cancel`: it let go before. `at-once`: a key, or reduced motion.
 */
export type GlideWay = "next" | "sounding" | "back" | "swipe" | "cancel" | "at-once";

/** How one form of a word looks on this frame. All but `lift` run from 0 to 1. */
export interface FormLook {
  readonly letters: number;
  readonly strokes: number;
  /** How far the strokes are drawn, from left to right. */
  readonly drawn: number;
  /** How far the letters still are below their place, in px. */
  readonly lift: number;
}

export interface WordLook extends WordPlace {
  readonly forms: readonly FormLook[];
}

/** The words of a Build-up in motion. Every method may be called at any moment, and the latest call wins. */
export interface StepGlide {
  /** Whether the words stand in their places, and the new word is there. */
  readonly isStill: boolean;
  /** Sends the words to a step from where they are, with the speed they have. */
  go(step: number, way: GlideWay): void;
  /** Gives new places, after a resize or another voice. Words that stand still are there at once. */
  fit(steps: readonly GlideStep[]): void;
  /** A finger is `by` px from where it took the words, at `time` in ms. To the left is the next step. */
  drag(by: number, time: number): void;
  advance(ms: number): void;
  look(id: number): WordLook | undefined;
  /** How visible the title and the meanings of a step are, from 0 to 1. */
  title(step: number): number;
  meanings(step: number): number;
}

/**
 * The motion of a Build-up without the page: known words glide on one spring that never swings over, and a
 * new word arrives when they are nearly there. `forms` says how many forms each word has, by its id.
 */
export function createStepGlide(
  firstSteps: readonly GlideStep[],
  forms: ReadonlyMap<number, number>,
  first = 0,
): StepGlide {
  let steps = firstSteps;
  let step = first;
  let settling: Settling | undefined;
  let held: Held | undefined;
  let veil = ramp(1);
  const lean = axis(0);
  const words = new Map(
    [...forms].map(([id, count]) => [id, wordAt(placeNear(steps, id, first), count)]),
  );
  const titles = steps.map((_step, index) => ramp(index === first ? 1 : 0));
  const meanings = steps.map((_step, index) => ramp(index === first ? 1 : 0));
  standStill();

  function wordsOf(index: number): GlideStep {
    return steps[index] ?? [];
  }

  function standStill(): void {
    settling = undefined;
    held = undefined;
    veil = ramp(1);
    Object.assign(lean, axis(0));
    for (const [index, title] of titles.entries())
      Object.assign(title, ramp(index === step ? 1 : 0));
    for (const [index, meaning] of meanings.entries()) {
      Object.assign(meaning, ramp(index === step ? 1 : 0));
    }
    const here = new Map(wordsOf(step).map((word) => [word.id, word]));
    for (const [id, word] of words) {
      const said = here.get(id);
      word.isHere = said !== undefined;
      word.leaves = false;
      if (said !== undefined) stand(word, said.place);
      for (const [index, form] of word.forms.entries()) {
        const isSaid = index === said?.form;
        form.letters = ramp(isSaid ? 1 : 0);
        form.strokes = ramp(isSaid ? 1 : 0);
        form.drawn = ramp(1);
        form.lifts = false;
      }
    }
  }

  function arrive(after: number): void {
    for (const { id, form: said } of wordsOf(step)) {
      const form = words.get(id)?.forms[said];
      if (form?.waits !== true) continue;
      form.waits = false;
      form.letters = { ...form.letters, to: 1, wait: after, time: lettersTime };
      form.drawn = { ...form.drawn, to: 1, wait: after, time: drawTime };
    }
    const meaning = meanings[step];
    if (meaning !== undefined) {
      Object.assign(meaning, { to: 1, wait: after, time: lettersTime });
    }
  }

  function showNew(): void {
    for (const { id, form: said } of wordsOf(step)) {
      const form = words.get(id)?.forms[said];
      if (form?.waits !== true) continue;
      form.waits = false;
      form.letters = ramp(1);
      form.drawn = ramp(1);
    }
    const meaning = meanings[step];
    if (meaning !== undefined) Object.assign(meaning, ramp(1));
  }

  function changesRow(from: number, to: number): boolean {
    const rows = new Map(wordsOf(from).map(({ id, row }) => [id, row]));
    return wordsOf(to).some(({ id, row }) => (rows.get(id) ?? row) !== row);
  }

  /** Words and meanings that a finger made paler go on from there. */
  function keepVeil(): void {
    for (const word of words.values()) {
      if (!word.leaves) continue;
      word.leaves = false;
      for (const form of word.forms) {
        form.letters.at *= veil.at;
        form.strokes.at *= veil.at;
      }
    }
    for (const meaning of meanings) meaning.at *= veil.at;
    veil = ramp(1);
  }

  function send(way: Exclude<GlideWay, "at-once">, from: number): void {
    const turnsBack = way === "back" && settling !== undefined;
    if (way !== "cancel") keepVeil();
    const rowsBefore = new Map(wordsOf(from).map(({ id, row }) => [id, row]));
    const crosses = changesRow(from, step);
    const here = new Map(wordsOf(step).map((word) => [word.id, word]));
    for (const [id, word] of words) {
      const said = here.get(id);
      if (said === undefined) {
        leave(word);
        continue;
      }
      if (!word.forms.some(isSeen)) {
        stand(word, said.place);
        word.forms.forEach((form, index) => {
          Object.assign(form, hiddenForm(), { waits: index === said.form, lifts: true });
          if (index === said.form) form.strokes = ramp(1);
        });
      } else {
        const returns = !word.isHere;
        aim(
          word,
          said.place,
          waitsFor(way, {
            crosses,
            drops: (rowsBefore.get(id) ?? said.row) < said.row,
            turnsBack,
          }),
        );
        for (const [index, form] of word.forms.entries()) {
          if (index !== said.form) {
            Object.assign(form, { waits: false, lifts: false });
            form.letters = { ...form.letters, to: 0, wait: 0, time: letterChange / 2 };
            form.strokes = { ...form.strokes, to: 0, wait: 0, time: letterChange / 2 };
          } else if (returns) {
            form.letters = { ...form.letters, to: 1, wait: 0, time: lettersTime };
            form.strokes = { ...form.strokes, to: 1, wait: 0, time: lettersTime };
            form.drawn = { ...form.drawn, to: 1, wait: 0 };
          } else if (form.letters.to === 0 && !form.waits) {
            Object.assign(form, { lifts: false });
            form.letters = {
              ...form.letters,
              to: 1,
              wait: letterChange / 2,
              time: letterChange / 2,
            };
            form.strokes = ramp(1);
            form.drawn = { at: 0, to: 1, wait: 0, time: drawTime };
          }
        }
      }
      word.isHere = true;
    }
    lean.to = 0;
    lean.wait = 0;
    for (const [index, title] of titles.entries()) {
      if (index !== step) Object.assign(title, { to: 0, wait: 0, time: outTime });
      else if (title.to === 0) Object.assign(title, { to: 1, wait: outTime, time: lettersTime });
    }
    for (const [index, meaning] of meanings.entries()) {
      if (index !== step) Object.assign(meaning, { to: 0, wait: 0, time: outTime });
    }
    if (way === "cancel") veil = { ...veil, to: 1, wait: 0, time: lettersTime };
    const after = crosses ? arrivesAfterRows : arrivesAfter;
    if (way === "next") {
      arrive(after);
      settling = { isNear: true, left: after + arrivalTime };
    } else if (way === "sounding") {
      showNew();
      settling = { isNear: true, left: after };
    } else if (way === "back") {
      const returns = crosses ? returnsAfterRows : arrivesAfter;
      arrive(returns);
      settling = { isNear: true, left: returns + lettersTime };
    } else {
      settling = { isNear: false, left: way === "swipe" ? arrivalTime : lettersTime };
    }
  }

  function isNear(): boolean {
    return wordsOf(step).every(({ id }) => {
      const word = words.get(id);
      if (word === undefined) return true;
      const [across, down] = [word.x.to - word.x.at, word.y.to - word.y.at];
      return Math.hypot(across, down) <= nearly;
    });
  }

  return {
    get isStill() {
      return settling === undefined && held === undefined;
    },
    go(to, way) {
      const from = step;
      step = to;
      held = undefined;
      if (way === "at-once") standStill();
      else send(way, from);
    },
    fit(next) {
      const isAtRest = settling === undefined && held === undefined;
      steps = next;
      if (isAtRest) {
        standStill();
        return;
      }
      for (const { id, place } of wordsOf(step)) {
        const word = words.get(id);
        if (word === undefined) continue;
        for (const name of axisNames) word[name].to = place[name];
        if (word.forms.every(({ letters }) => letters.at === 0)) stand(word, place);
      }
    },
    drag(by, time) {
      held ??= {
        starts: new Map([...words].map(([id, word]) => [id, placeOf(word)])),
        lean: lean.at,
        time,
      };
      const passed = Math.max(1, time - held.time);
      held.time = time;
      const other = by < 0 ? step + 1 : step - 1;
      const hasOther = other >= 0 && other < steps.length;
      const share = hasOther ? Math.min(1, Math.abs(by) / wholeWay) : 0;
      const crosses = hasOther && changesRow(step, other);
      const there = new Map((hasOther ? wordsOf(other) : []).map((word) => [word.id, word.place]));
      for (const { id, place } of wordsOf(step)) {
        const word = words.get(id);
        const start = held.starts.get(id);
        if (word === undefined || start === undefined) continue;
        const goal = there.get(id) ?? place;
        word.leaves = hasOther && !there.has(id);
        for (const name of axisNames) {
          const part = crosses ? partOf(name, share, by < 0) : share;
          const asked = mix(place[name], goal[name], part);
          follow(word[name], asked + (start[name] - place[name]) * (1 - share), passed);
        }
      }
      const given = hasOther ? 0 : Math.sign(by) * Math.min(mostLean, Math.abs(by) * endGive);
      follow(lean, given + held.lean * (1 - share), passed);
      const fades = crosses && by > 0 ? fadesFirst : fadesWithin;
      veil = ramp(Math.max(0, 1 - share / fades));
    },
    advance(ms) {
      for (const word of words.values()) {
        if (held === undefined) for (const name of axisNames) spring(word[name], ms);
        for (const form of word.forms) {
          for (const name of rampNames) run(form[name], ms);
        }
      }
      for (const one of [...titles, ...meanings]) run(one, ms);
      if (held !== undefined) return;
      spring(lean, ms);
      run(veil, ms);
      if (settling === undefined) return;
      if (settling.isNear) settling.left -= ms;
      else if (isNear()) {
        settling.isNear = true;
        arrive(0);
      }
      if (settling.left <= 0) standStill();
    },
    look(id) {
      const word = words.get(id);
      if (word === undefined) return undefined;
      const stays = held === undefined && veil.at === 1;
      const share = word.leaves || !(stays || word.isHere) ? veil.at : 1;
      const { x, ...place } = placeOf(word);
      return {
        ...place,
        x: x + lean.at,
        forms: word.forms.map(({ letters, strokes, drawn, lifts }) => ({
          letters: letters.at * share,
          strokes: strokes.at * share,
          drawn: drawn.at,
          lift: lifts ? (1 - letters.at) * arrivalLift : 0,
        })),
      };
    },
    title: (index) => titles[index]?.at ?? 0,
    meanings: (index) => (meanings[index]?.at ?? 0) * (index === step ? veil.at : 1),
  };
}

const axisNames = ["x", "y", "word", "rise", "high"] as const;
const rampNames = ["letters", "strokes", "drawn"] as const;

/** The spring of the glide: it answers in 0.36 s and never swings over. In 1 / ms. */
const stiffness = (2 * Math.PI) / 360;
const arrivesAfter = 240;
const arrivesAfterRows = 400;
/** When the meanings come back after a step back in which words change their row. */
const returnsAfterRows = 440;
/** From the start of an arrival until all stands still, in ms. */
const arrivalTime = 280;
const lettersTime = 180;
const drawTime = 220;
const outTime = 90;
const leaveTime = 80;
const letterChange = 120;
const arrivalLift = 8;
/** How close the known words are to their places when a new word comes after a swipe, in px. */
const nearly = 4;
/** How far a finger goes from one step to the next, in px. */
const wholeWay = 160;
const endGive = 0.25;
const mostLean = 24;
/** The part of the way on which one direction goes first, when words change their row. */
const downFirst = 0.4;
const sideFirst = 0.6;
/** The part of the way after which words and meanings that a swipe takes away are gone. */
const fadesWithin = 0.4;
/** The same when words come back from a lower row, over the place of those that leave. They wait for that. */
const fadesFirst = 0.15;
/** A finger that rests this long before it lets go gives no speed, in ms. */
const pause = 60;

/** One length in motion. The speed is in px per ms. */
interface Axis {
  at: number;
  speed: number;
  to: number;
  wait: number;
}

/** Something that appears or goes away at an even speed. `time` is for the whole way, in ms. */
interface Ramp {
  at: number;
  to: number;
  wait: number;
  time: number;
}

interface MovingForm {
  letters: Ramp;
  strokes: Ramp;
  drawn: Ramp;
  /** Whether it waits for the known words before it arrives. */
  waits: boolean;
  lifts: boolean;
}

interface MovingWord extends Record<(typeof axisNames)[number], Axis> {
  isHere: boolean;
  /** Whether the step that a finger moves towards does not have it. It then fades with `veil`. */
  leaves: boolean;
  readonly forms: readonly MovingForm[];
}

interface Settling {
  /** Whether the time runs already. After a swipe it runs once the known words are nearly there. */
  isNear: boolean;
  left: number;
}

interface Held {
  readonly starts: ReadonlyMap<number, WordPlace>;
  readonly lean: number;
  time: number;
}

interface AxisWaits {
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

interface Turn {
  readonly crosses: boolean;
  /** Whether the word goes to a lower row. */
  readonly drops: boolean;
  /** Whether the words were still on their way, so they answer at once. */
  readonly turnsBack: boolean;
}

function waitsFor(way: GlideWay, { crosses, drops, turnsBack }: Turn): AxisWaits {
  if ((way === "next" || way === "sounding") && crosses)
    return { x: drops ? 120 : 150, y: 0, size: 0 };
  if (turnsBack) return { x: 0, y: crosses ? 120 : 0, size: 0 };
  if (way === "back") return { x: 60, y: crosses ? 230 : 60, size: 60 };
  return { x: 0, y: 0, size: 0 };
}

function partOf(name: keyof WordPlace, share: number, isForward: boolean): number {
  if (name === "x") {
    return isForward
      ? Math.max(0, (share - downFirst) / (1 - downFirst))
      : Math.min(1, Math.max(0, share - fadesFirst) / (sideFirst - fadesFirst));
  }
  if (name === "y") {
    return isForward
      ? Math.min(1, share / downFirst)
      : Math.max(0, (share - sideFirst) / (1 - sideFirst));
  }
  return share;
}

function wordAt(place: WordPlace, forms: number): MovingWord {
  return {
    x: axis(place.x),
    y: axis(place.y),
    word: axis(place.word),
    rise: axis(place.rise),
    high: axis(place.high),
    isHere: false,
    leaves: false,
    forms: Array.from({ length: forms }, hiddenForm),
  };
}

function hiddenForm(): MovingForm {
  return {
    letters: ramp(0),
    strokes: ramp(0),
    drawn: { at: 0, to: 0, wait: 0, time: drawTime },
    waits: false,
    lifts: false,
  };
}

function isSeen({ letters, strokes, drawn }: MovingForm): boolean {
  return letters.at > 0 || (strokes.at > 0 && drawn.at > 0);
}

function placeNear(steps: readonly GlideStep[], id: number, step: number): WordPlace {
  const places = steps.flatMap((words, index) =>
    words
      .filter((word) => word.id === id)
      .map(({ place }) => ({ place, away: Math.abs(index - step) })),
  );
  return places.toSorted((one, other) => one.away - other.away)[0]?.place ?? nowhere;
}

const nowhere: WordPlace = { x: 0, y: 0, word: 1, rise: 0, high: 0 };

function placeOf({ x, y, word, rise, high }: MovingWord): WordPlace {
  return { x: x.at, y: y.at, word: word.at, rise: rise.at, high: high.at };
}

function stand(word: MovingWord, place: WordPlace): void {
  for (const name of axisNames) Object.assign(word[name], axis(place[name]));
}

function aim(word: MovingWord, place: WordPlace, { x, y, size }: AxisWaits): void {
  const waits = { x, y, word: size, rise: size, high: size };
  for (const name of axisNames) {
    word[name].to = place[name];
    word[name].wait = waits[name];
  }
}

function leave(word: MovingWord): void {
  word.isHere = false;
  for (const name of axisNames) Object.assign(word[name], axis(word[name].at));
  for (const form of word.forms) {
    form.waits = false;
    form.letters = { ...form.letters, to: 0, wait: 0, time: leaveTime };
    form.strokes = { ...form.strokes, to: 0, wait: 0, time: leaveTime };
  }
}

function axis(at: number): Axis {
  return { at, speed: 0, to: at, wait: 0 };
}

function ramp(at: number): Ramp {
  return { at, to: at, wait: 0, time: lettersTime };
}

/** The exact way of a critically damped spring. While it waits, it only loses its speed. */
function spring(one: Axis, ms: number): void {
  const waited = Math.min(ms, one.wait);
  if (waited > 0) {
    const kept = Math.exp(-stiffness * waited);
    one.at += (one.speed * (1 - kept)) / stiffness;
    one.speed *= kept;
    one.wait -= waited;
  }
  const time = ms - waited;
  if (time <= 0) return;
  const away = one.at - one.to;
  const pull = one.speed + stiffness * away;
  const kept = Math.exp(-stiffness * time);
  one.at = one.to + (away + pull * time) * kept;
  one.speed = (one.speed - stiffness * pull * time) * kept;
}

function run(one: Ramp, ms: number): void {
  const waited = Math.min(ms, one.wait);
  one.wait -= waited;
  const by = (ms - waited) / one.time;
  one.at = one.to > one.at ? Math.min(one.to, one.at + by) : Math.max(one.to, one.at - by);
}

/** Moves with the finger, and remembers the speed for the moment it lets go. */
function follow(one: Axis, at: number, passed: number): void {
  one.speed = passed > pause ? 0 : (at - one.at) / passed;
  one.at = at;
}

function mix(from: number, to: number, share: number): number {
  return from + (to - from) * share;
}
