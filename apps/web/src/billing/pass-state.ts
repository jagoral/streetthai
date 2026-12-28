import type { EntitlementView } from "./use-entitlement.ts";

/** What a page can say about the Thailand Pass of a Learner. */
export type PassState =
  | { readonly kind: "none" }
  | { readonly kind: "free_days" | "paid"; readonly endsAt: Date; readonly isCancelled: boolean }
  /** The hour of a payment has passed, and the server waits for Paddle's answer. */
  | { readonly kind: "payment_due"; readonly dueAt: Date }
  /** This device could not ask since the last payment was due, or an older app in another tab wrote what it knows. `openUntil` is `null` when it has locked already. */
  | { readonly kind: "needs_signal"; readonly openUntil: Date | null }
  | { readonly kind: "refused"; readonly refusedAt: Date }
  | { readonly kind: "ended"; readonly endedAt: Date }
  /** A 90-day Pass, which was sold before the monthly one. */
  | { readonly kind: "old_pass"; readonly endsAt: Date };

export function passState(access: EntitlementView, now: Date): PassState {
  const { status, hasPaidAccess, inOfflineAllowance, expiresAt, passEndedAt, pass } = access;
  if (hasPaidAccess && status === "thailand_pass" && expiresAt !== null) {
    return inOfflineAllowance
      ? { kind: "ended", endedAt: expiresAt }
      : { kind: "old_pass", endsAt: expiresAt };
  }
  if (pass?.phase === "payment_refused" && pass.endsAt !== null) {
    return { kind: "refused", refusedAt: pass.endsAt };
  }
  if ((pass?.phase === "free_days" || pass?.phase === "paid") && pass.endsAt !== null) {
    const { phase, endsAt, isCancelled } = pass;
    if (hasPaidAccess && now < endsAt) return { kind: phase, endsAt, isCancelled };
    if (isCancelled) return { kind: "ended", endedAt: endsAt };
    if (hasPaidAccess && !inOfflineAllowance) return { kind: "payment_due", dueAt: endsAt };
    return { kind: "needs_signal", openUntil: access.offlineAllowanceEndsAt };
  }
  if (hasPaidAccess && status === "subscription") {
    return { kind: "needs_signal", openUntil: access.offlineAllowanceEndsAt };
  }
  return passEndedAt === null ? { kind: "none" } : { kind: "ended", endedAt: passEndedAt };
}

/** Whether the account has a Thailand Pass already, so that no page may offer it a new one. */
export function hasPass({ kind }: PassState): boolean {
  return kind !== "none" && kind !== "ended";
}
