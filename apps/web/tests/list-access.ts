import type { PhraseListProps } from "../src/features/phrases/phrase-list.tsx";
import { createPaywallOpener } from "../src/features/paywall/paywall-opener.ts";

type AccessProps = Pick<PhraseListProps, "access" | "opener">;

/** The list as a Learner without a Thailand Pass sees it. */
export function freeList(passEndedAt: Date | null = null): AccessProps {
  return { access: { hasPaidAccess: false, passEndedAt }, opener: createPaywallOpener() };
}

/** The list as a Learner with an active Thailand Pass sees it. */
export function passList(): AccessProps {
  return { access: { hasPaidAccess: true, passEndedAt: null }, opener: createPaywallOpener() };
}
