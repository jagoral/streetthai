import { saidSoFar } from "../conversation/conversation-steps.ts";
import type { ConversationStore } from "../conversation/conversation-store.ts";
import type { KnownLines } from "../daily-talk/line-memory.ts";
import type { LearnerLines } from "../lines/learner-lines.ts";
import type { KnownBefore, TaughtLine } from "./visit-run.ts";

/** Everything on the device that tells which lines somebody has met. It is only read. */
export interface MetBefore extends Pick<LearnerLines, "taught"> {
  readonly memory: Pick<KnownLines, "knownLine">;
  readonly conversation: Pick<ConversationStore, "read" | "readPlace" | "hasSaidLines">;
}

/**
 * What somebody has met in any way that the app has: a phrase, a Topic, an old talk, or the first conversation, also one
 * that they left halfway.
 */
export function knownBefore({ taught, memory, conversation }: MetBefore): KnownBefore {
  const met = new Set([...taught, ...saidSoFar(conversation)]);
  return {
    hasLearned: met.size > 0,
    knows: (line) =>
      [line, ...(sameLines[line] ?? [])].some((id) => met.has(id) || !memory.knownLine(id).isNew),
  };
}

/** Phrases of the library that are the very same line. */
const sameLines: Partial<Record<TaughtLine, readonly string[]>> = { "im-good#2": ["eaten-yet"] };
