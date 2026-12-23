import type { PhraseListProps } from "../src/features/phrases/phrase-list.tsx";
import { createFocusReturn } from "../src/lib/focus-return.ts";

type AccessProps = Pick<PhraseListProps, "access" | "focusReturn">;

/** The list as a Learner without a Thailand Pass sees it. */
export function freeList(passEndedAt: Date | null = null): AccessProps {
  return { access: { hasPaidAccess: false, passEndedAt }, focusReturn: createFocusReturn() };
}

/** The list as a Learner with an active Thailand Pass sees it. */
export function passList(): AccessProps {
  return { access: { hasPaidAccess: true, passEndedAt: null }, focusReturn: createFocusReturn() };
}
