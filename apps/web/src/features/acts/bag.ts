import { lineWords, type WordLine } from "@streetthai/content";
import { useReducer } from "react";
import type { Answering } from "./use-act-after-voice.ts";
import type { Acting } from "./use-acting.ts";

/** What the bag of mango does for one word of "I've brought you something." */
export type BagAct = "hops" | "rocks" | "comes" | "is-given" | "bows";

/** Where the bag stands: on the Learner's side of the desk or beside Ploy's coffee. Or half of the mango is eaten. */
export type BagSpot = "yours" | "hers" | "eaten";

export interface BagPose {
  /** Where it is when nothing moves any more. */
  readonly spot: BagSpot;
  /** The last act, which is the only one that may still move. */
  readonly moving: BagAct | "comes-again" | "is-eaten" | undefined;
  /** Counts the acts, so that the same one can begin again. */
  readonly moves: number;
  /** How many words of the line have acted since it began. */
  readonly acted: number;
}

export type BagEvent =
  | { readonly type: "begin" }
  | { readonly type: "reach" | "tap"; readonly acts: BagActs; readonly word: number }
  | { readonly type: "eat" }
  | { readonly type: "rest" };

export type BagActs = readonly (BagAct | undefined)[];

export const bagAtFirst: BagPose = { spot: "yours", moving: undefined, moves: 0, acted: 0 };

export function afterBagEvent(pose: BagPose, event: BagEvent): BagPose {
  switch (event.type) {
    case "begin":
      return { ...bagAtFirst, moves: pose.moves };
    case "reach":
      return actedUpTo(pose, event.acts, event.word + 1);
    case "tap":
      return withAct(actedUpTo(pose, event.acts, event.acts.length), event.acts[event.word]);
    case "eat":
      return { ...pose, spot: "eaten", moving: "is-eaten", moves: pose.moves + 1 };
    case "rest":
      return { ...pose, moving: undefined };
  }
}

function actedUpTo(pose: BagPose, acts: BagActs, end: number): BagPose {
  if (end <= pose.acted) return pose;
  return { ...acts.slice(pose.acted, end).reduce(withAct, pose), acted: end };
}

function withAct(pose: BagPose, act: BagAct | undefined): BagPose {
  if (act === undefined) return { ...pose, moving: undefined };
  const isHers = pose.spot === "hers" || act === "comes" || act === "is-given";
  const moving = act === "comes" && pose.spot === "hers" ? "comes-again" : act;
  return { ...pose, spot: isHers ? "hers" : "yours", moving, moves: pose.moves + 1 };
}

const actsByMeaning: Readonly<Record<string, BagAct>> = {
  have: "hops",
  something: "rocks",
  come: "comes",
  "as a gift": "is-given",
};

/** What the bag does for each word, and nothing for a line that gives nobody anything. */
export function actsWithBag(id: string, line: WordLine): BagActs | undefined {
  if (id !== "brought-you-something") return undefined;
  return lineWords(line).map(({ isParticle, meaning = "" }) =>
    isParticle ? "bows" : actsByMeaning[meaning],
  );
}

export interface Bag {
  readonly pose: BagPose;
  /** What the words of a line of the Learner do with it. */
  readonly actingOf: (id: string, line: WordLine, isThere: boolean) => Acting | undefined;
  /** Ploy has thanked for it, and then she eats. */
  readonly eating: Answering;
}

/** The bag that goes over Ploy's desk. Draw `pose`. */
export function useBag(): Bag {
  const [pose, tell] = useReducer(afterBagEvent, bagAtFirst);
  return {
    pose,
    actingOf(id, line, isThere) {
      const acts = actsWithBag(id, line);
      return (
        acts && {
          acts,
          isThere,
          tell: (event) => tell(event.type === "begin" ? event : { ...event, acts }),
        }
      );
    },
    eating: { act: () => tell({ type: "eat" }), rest: () => tell({ type: "rest" }) },
  };
}
