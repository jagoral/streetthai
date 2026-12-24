import type { TopicPhrase } from "./loader.ts";

/** Whether the app opens a phrase. `unknown` lasts until the app knows the Learner's access. */
export type PhraseGate = "open" | "locked" | "unknown";

/** The part of an evaluated Entitlement that opens phrases. */
export interface PaidAccess {
  readonly hasPaidAccess: boolean;
}

/**
 * The one access rule (ADR-0012): combines the label of the phrase's Topic with the Learner's Entitlement, or with
 * `undefined` while the app does not know it yet. A free phrase never waits for the answer. The
 * phrase's Reply Variants follow it.
 */
export function phraseGate(
  { access }: Pick<TopicPhrase, "access">,
  entitlement: PaidAccess | undefined,
): PhraseGate {
  if (access === "free") return "open";
  if (entitlement === undefined) return "unknown";
  return entitlement.hasPaidAccess ? "open" : "locked";
}
