import { streetRows, type StreetLine, type StreetLineId } from "./street-talk.ts";

/** What the screen shows and offers at one moment of the story. */
export interface StreetView {
  readonly stage: StreetStage;
  /** The line that hangs over the lane. Its words come only once it was heard and answered. */
  readonly line?: StreetLineId;
  readonly isRead: boolean;
  /** The line of Lek that this one answers. */
  readonly answered?: StreetLineId;
  /** Whether the Learner hears for the first time how lines are heard again and said. */
  readonly isFirst?: boolean;
  readonly answers: readonly StreetLineId[];
  /** The answers that were heard. Only these show what they mean. */
  readonly heard?: readonly StreetLineId[];
  /** The row of a long line that is said alone. */
  readonly row?: number;
  /** The answer that did not fit. */
  readonly missed?: StreetLineId;
  /** What the ball does now. Without it, the ball waits. */
  readonly ball?: StreetBall;
}

export type StreetStage =
  | "dark"
  | "listen"
  | "choose"
  | "read"
  | "cook"
  | "dark-again"
  | "your-turn"
  | "lit"
  | "theft"
  | "end";

export type StreetBall = "start" | "again" | "thank" | "begin" | "say" | "restart";

/** What the Learner does. */
export type StreetAct =
  | { readonly type: "ball" }
  | { readonly type: "answer"; readonly id: StreetLineId }
  | HearAct
  /** Asks for the words of the own line in the dark. */
  | { readonly type: "help" };

/** Hears a line on the page again, or one of its words. */
export interface HearAct {
  readonly type: "hear";
  readonly id: StreetLineId;
  readonly word?: number;
}

/** What the story needs from the lane. Tests pass their own. */
export interface StreetScene {
  /** Says a line. As its last syllable sounds, the look goes to `next`. */
  say(line: StreetLineId, next?: StreetGaze): Promise<void>;
  /** Says only some words of a line, from `first` to `last`. */
  sayWords(line: StreetLineId, first: number, last: number): Promise<void>;
  stopVoice(): void;
  sleep(milliseconds: number): Promise<void>;
  /** How bright the things of earlier lines stay, 0 to 1. */
  dimTo(level: number): void;
  forget(line: StreetLineId): void;
  darken(): void;
  /** How high the fire burns under the wok, 0 to 1. */
  cook(fire: number): void;
  setTable(table: StreetTable): void;
  /** Switches every light off or on at once. */
  blackOut(isOut: boolean): void;
  lookAt(what: StreetGaze): void;
}

/** Where the Learner looks: at the whole lane, or at one thing from near. */
export type StreetGaze = "lane" | "food" | "cat" | "table" | "plate";

/** `robbed` once the cat has taken the egg. */
export type StreetTable = "empty" | "served" | "robbed";

export interface StreetStory {
  readonly view: () => StreetView;
  readonly subscribe: (changed: () => void) => () => void;
  act(act: StreetAct): void;
  /** Tells the story until its end, again and again, until `signal` stops it. */
  run(signal: AbortSignal): Promise<void>;
}

/** The answers Lek may get, as they are heard. Only the first of `fits` fits. */
const turns = {
  hungry: { answers: ["hungry", "bill"], fits: "hungry" },
  order: { answers: ["delicious", "order"], fits: "order" },
} as const satisfies Readonly<Record<string, Turn>>;

/** What a line is about, where that is one thing. */
const gazes: Partial<Record<StreetLineId, StreetGaze>> = {
  eaten: "table",
  hungry: "cat",
  what: "food",
  order: "food",
  here: "plate",
};

interface Turn {
  readonly answers: readonly StreetLineId[];
  readonly fits: StreetLineId;
}

const quiet: StreetView = { stage: "dark", isRead: false, answers: [] };

export function createStreetStory(
  lane: StreetScene,
  lines: Readonly<Record<StreetLineId, Pick<StreetLine, "by" | "syllables">>>,
): StreetStory {
  let view: StreetView = { ...quiet, ball: "start" };
  const watching = new Set<() => void>();
  let waiting: ((act: StreetAct) => void) | undefined;

  const show = (next: StreetView) => {
    view = next;
    for (const changed of watching) changed();
  };
  const nextAct = () =>
    new Promise<StreetAct>((resolve) => {
      waiting = resolve;
    });
  const hear = ({ id, word }: HearAct) => {
    if (word !== undefined) return lane.sayWords(id, word, word);
    return view.row === undefined ? lane.say(id) : sayRow(id, view.row);
  };
  const sayRow = (id: StreetLineId, row: number) => {
    const rows = streetRows(lines[id]);
    const first = rows.slice(0, row).flat().length;
    return lane.sayWords(id, first, first + (rows[row]?.length ?? 1) - 1);
  };

  /** Waits for the ball. Until then, lines can be heard again and words can be shown. */
  const ball = async () => {
    for (;;) {
      const act = await nextAct();
      if (act.type === "hear") void hear(act);
      if (act.type === "help") show({ ...view, isRead: true });
      if (act.type !== "ball") continue;
      lane.stopVoice();
      return;
    }
  };

  /** Goes near to what a line is about, in the dark. The polite word at its end shows the lane again. */
  async function says(line: StreetLineId, dim: number, more: Partial<StreetView> = {}) {
    const near = gazes[line];
    lane.dimTo(dim);
    lane.lookAt(near ?? "lane");
    show({ ...quiet, ...more, stage: "listen", line });
    await lane.sleep(near === undefined ? 260 : 650);
    await lane.say(line, line === "order" || line === "here" ? undefined : "lane");
  }

  async function choose(asked: StreetLineId, { answers, fits }: Turn) {
    let offered: StreetView = {
      ...quiet,
      stage: "choose",
      answered: asked,
      answers,
      heard: [],
      ball: "again",
    };

    /** Plays answers one after the other, or until the Learner does something. Each one then shows its meaning. */
    const hearAnswers = async (unheard: readonly StreetLineId[], stopped: AbortSignal) => {
      for (const line of unheard) {
        if (stopped.aborted) return;
        show({ ...offered, line });
        await lane.say(line);
        lane.forget(line);
        if (stopped.aborted) return;
        offered = { ...offered, heard: [...(offered.heard ?? []), line] };
        show({ ...offered, line });
        await lane.sleep(700);
      }
      if (!stopped.aborted) show(offered);
    };

    let unheard: readonly StreetLineId[] = answers;
    for (;;) {
      const hearing = new AbortController();
      const next = nextAct();
      lane.lookAt("lane");
      lane.dimTo(0.05);
      void hearAnswers(unheard, hearing.signal);
      const act = await next;
      hearing.abort();
      lane.stopVoice();
      unheard = offered.answers;
      if (act.type === "ball") await says(asked, 0.3);
      if (act.type === "hear") unheard = [act.id];
      if (act.type !== "answer") continue;
      lane.forget(act.id);
      await says(act.id, 0.025, { isRead: act.id !== fits });
      if (act.id === fits) return;
      const missed = act.id;
      show({ ...quiet, stage: "read", line: missed, isRead: true, missed, ball: "again" });
      await ball();
      lane.forget(missed);
      offered = { ...offered, answers: [fits] };
      unheard = [fits];
      await says(asked, 0.3);
    }
  }

  async function read(line: StreetLineId, more: Partial<StreetView> = {}) {
    show({ ...quiet, stage: "read", line, isRead: true, ball: "say", ...more });
    await ball();
  }

  /** A long line first row by row, then whole. */
  async function practise(line: StreetLineId) {
    for (const row of streetRows(lines[line]).keys()) {
      show({ ...quiet, stage: "read", line, isRead: true, row, ball: "say" });
      void sayRow(line, row);
      await ball();
    }
    show({ ...quiet, stage: "read", line, isRead: true, ball: "say" });
    void lane.say(line);
    await ball();
  }

  async function theTalk() {
    await says("eaten", 0.5, { isFirst: true });
    await lane.sleep(800);
    await choose("eaten", turns.hungry);
    lane.dimTo(0.7);
    await read("hungry", { isFirst: true });
    await says("what", 0.06);
    await choose("what", turns.order);
    lane.cook(1);
    show({ ...quiet, stage: "cook", line: "order", isRead: true });
    await lane.sleep(2600);
    lane.cook(0);
    lane.dimTo(0.12);
    await practise("order");
    lane.dimTo(0.08);
    show({ ...quiet, stage: "listen" });
    await lane.sleep(900);
    lane.setTable("served");
    await says("here", 0.08);
    lane.dimTo(0.4);
    await read("here", { ball: "thank" });
    await says("thanks", 0.12);
    lane.dimTo(0.7);
    await read("thanks");
  }

  async function theTalkAgain(order: readonly StreetLineId[]) {
    lane.darken();
    lane.setTable("empty");
    lane.lookAt("lane");
    show({ ...quiet, stage: "dark-again", ball: "begin" });
    await ball();
    let answered: StreetLineId | undefined;
    for (const line of order) {
      if (line === "here") lane.setTable("served");
      if (lines[line].by === "lek") {
        answered = line;
        await says(line, 0.5);
        continue;
      }
      lane.dimTo(0.04);
      show({
        ...quiet,
        stage: "your-turn",
        line,
        ball: "say",
        ...(answered !== undefined && { answered }),
      });
      await ball();
      await says(line, 0.06, { isRead: true });
      if (line === "order") {
        lane.cook(1);
        await lane.sleep(1500);
        lane.cook(0);
      }
      await lane.sleep(420);
    }
    await theTheft();
    show({ ...quiet, stage: "end", ball: "restart" });
    await ball();
  }

  /** The whole lane is lit. The light fails for a moment, and the egg is gone. */
  async function theTheft() {
    lane.dimTo(1);
    lane.lookAt("lane");
    show({ ...quiet, stage: "lit" });
    await lane.sleep(2800);
    lane.blackOut(true);
    await lane.sleep(420);
    lane.setTable("robbed");
    lane.lookAt("plate");
    await lane.sleep(1100);
    lane.dimTo(0.3);
    lane.blackOut(false);
    show({ ...quiet, stage: "theft" });
    await lane.sleep(4200);
    lane.lookAt("lane");
    lane.dimTo(0.6);
    await lane.sleep(900);
  }

  return {
    view: () => view,
    subscribe(changed) {
      watching.add(changed);
      return () => watching.delete(changed);
    },
    act(act) {
      const go = waiting;
      waiting = undefined;
      go?.(act);
    },
    async run(signal) {
      while (!signal.aborted) {
        await ball();
        await theTalk();
        while (!signal.aborted)
          await theTalkAgain(["eaten", "hungry", "what", "order", "here", "thanks"]);
      }
    },
  };
}
