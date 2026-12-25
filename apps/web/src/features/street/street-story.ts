import type { StreetLine, StreetLineId } from "./street-talk.ts";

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
  | "end";

export type StreetBall = "start" | "again" | "on" | "thank" | "begin" | "say" | "restart";

/** What the Learner does. */
export type StreetAct =
  | { readonly type: "ball" }
  | { readonly type: "answer"; readonly id: StreetLineId }
  /** Hears a line on the page again. */
  | { readonly type: "hear"; readonly id: StreetLineId }
  /** Asks for the words of the own line in the dark. */
  | { readonly type: "help" };

/** What the story needs from the lane. Tests pass their own. */
export interface StreetScene {
  say(line: StreetLineId): Promise<void>;
  stopVoice(): void;
  sleep(milliseconds: number): Promise<void>;
  /** How bright the things of earlier lines stay, 0 to 1. */
  dimTo(level: number): void;
  forget(line: StreetLineId): void;
  darken(): void;
  cook(isCooking: boolean): void;
  serve(isServed: boolean): void;
  lookAt(what: "lane" | "plate"): void;
}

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

interface Turn {
  readonly answers: readonly StreetLineId[];
  readonly fits: StreetLineId;
}

const quiet: StreetView = { stage: "dark", isRead: false, answers: [] };

export function createStreetStory(
  lane: StreetScene,
  lines: Readonly<Record<StreetLineId, Pick<StreetLine, "by">>>,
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
  /** Waits for the ball. Until then, lines can be heard again and words can be shown. */
  const ball = async () => {
    for (;;) {
      const act = await nextAct();
      if (act.type === "hear") void lane.say(act.id);
      if (act.type === "help") show({ ...view, isRead: true });
      if (act.type !== "ball") continue;
      lane.stopVoice();
      return;
    }
  };

  async function lekSays(line: StreetLineId, dim: number) {
    show({ ...quiet, stage: "listen", line });
    lane.dimTo(dim);
    await lane.sleep(260);
    await lane.say(line);
  }

  /** Plays answers one after the other, or until the Learner does something. */
  async function hearAnswers(
    offered: StreetView,
    unheard: readonly StreetLineId[],
    heard: AbortSignal,
  ) {
    for (const line of unheard) {
      if (heard.aborted) return;
      show({ ...offered, line });
      await lane.say(line);
      lane.forget(line);
      if (!heard.aborted) await lane.sleep(420);
    }
    if (!heard.aborted) show(offered);
  }

  async function choose(asked: StreetLineId, { answers, fits }: Turn) {
    let offered: StreetView = {
      ...quiet,
      stage: "choose",
      answered: asked,
      answers,
      ball: "again",
    };
    let unheard: readonly StreetLineId[] = answers;
    for (;;) {
      const hearing = new AbortController();
      const next = nextAct();
      lane.dimTo(0.3);
      void hearAnswers(offered, unheard, hearing.signal);
      const act = await next;
      hearing.abort();
      lane.stopVoice();
      unheard = offered.answers;
      if (act.type === "ball") await lekSays(asked, 0.45);
      if (act.type === "hear") unheard = [act.id];
      if (act.type !== "answer") continue;
      lane.forget(act.id);
      show({ ...quiet, stage: "listen", line: act.id, isRead: act.id !== fits });
      lane.dimTo(0.14);
      await lane.say(act.id);
      if (act.id === fits) return;
      const missed = act.id;
      show({ ...quiet, stage: "read", line: missed, isRead: true, missed, ball: "again" });
      await ball();
      lane.forget(missed);
      offered = { ...offered, answers: [fits] };
      unheard = [fits];
      await lekSays(asked, 0.45);
    }
  }

  async function read(line: StreetLineId, answered: StreetLineId, isFirst = false) {
    lane.dimTo(0.7);
    show({ ...quiet, stage: "read", line, answered, isRead: true, isFirst, ball: "on" });
    await ball();
  }

  async function theTalk() {
    await lekSays("eaten", 0.5);
    await choose("eaten", turns.hungry);
    await read("hungry", "eaten", true);
    await lekSays("what", 0.14);
    await choose("what", turns.order);
    lane.cook(true);
    show({ ...quiet, stage: "cook", line: "order", isRead: true });
    await lane.sleep(3600);
    lane.cook(false);
    lane.dimTo(0.1);
    show({ ...quiet, stage: "listen" });
    await lane.sleep(900);
    lane.serve(true);
    lane.lookAt("plate");
    await lekSays("here", 0.22);
    show({ ...quiet, stage: "read", line: "here", isRead: true, ball: "thank" });
    await ball();
    lane.lookAt("lane");
    show({ ...quiet, stage: "listen", line: "thanks" });
    lane.dimTo(0.3);
    await lane.say("thanks");
    await read("thanks", "here");
  }

  async function theTalkAgain(order: readonly StreetLineId[]) {
    lane.darken();
    lane.serve(false);
    show({ ...quiet, stage: "dark-again", ball: "begin" });
    await ball();
    let answered: StreetLineId | undefined;
    for (const line of order) {
      if (line === "here") lane.serve(true);
      if (lines[line].by === "lek") {
        answered = line;
        await lekSays(line, 0.5);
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
      show({ ...quiet, stage: "listen", line, isRead: true });
      lane.dimTo(0.5);
      await lane.say(line);
      if (line === "order") {
        lane.cook(true);
        await lane.sleep(1500);
        lane.cook(false);
      }
      await lane.sleep(420);
    }
    lane.dimTo(1);
    show({ ...quiet, stage: "lit" });
    await lane.sleep(3400);
    lane.dimTo(0.45);
    show({ ...quiet, stage: "end", ball: "restart" });
    await ball();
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
        await theTalkAgain(["eaten", "hungry", "what", "order", "here", "thanks"]);
        lane.darken();
        lane.serve(false);
        show({ ...quiet, ball: "start" });
      }
    },
  };
}
