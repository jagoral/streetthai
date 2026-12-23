import type { PaddlePriceIds, PaidEntitlementStatus } from "@streetthai/entitlements/client";

/**
 * The three Gate 3 offerings shown on the Paywall (`TOM-43`), with 90-Day Thailand Pass first.
 */
export const paywallPlanIds = ["pass90d", "monthly", "annual"] as const;

export type PaywallPlanId = (typeof paywallPlanIds)[number];

/**
 * Static display copy for one Paywall offering, aligned with `apps/web/src/legal/terms.ts` and
 * Paper `TOM-43`.
 */
export interface PaywallPlanOption {
  readonly id: PaywallPlanId;
  readonly title: string;
  readonly subline: string;
  readonly ctaLabel: string;
  readonly statementPrefix: string;
  readonly expectedStatus: PaidEntitlementStatus;
  readonly priceKey: keyof PaddlePriceIds;
}

/**
 * One verbatim row of the Post-Expiry Matrix (Chapter 02 / Paper `TOM-43`).
 */
export interface PostExpiryMatrixRow {
  readonly title: string;
  readonly titleNote?: string;
  readonly description: string;
}

/**
 * The three offerings in display order; 90-Day Thailand Pass is preselected by default.
 */
export const PAYWALL_PLAN_OPTIONS: readonly [
  PaywallPlanOption,
  PaywallPlanOption,
  PaywallPlanOption,
] = [
  {
    id: "pass90d",
    title: "90-Day Thailand Pass",
    subline: "$19.99 one-time · never auto-renews",
    ctaLabel: "Get 90-Day Pass - $19.99",
    statementPrefix: "Charged once by Paddle.",
    expectedStatus: "thailand_pass",
    priceKey: "pass90d",
  },
  {
    id: "monthly",
    title: "Monthly",
    subline: "$9.99/mo · renews each month",
    ctaLabel: "Start Monthly - $9.99/mo",
    statementPrefix: "Renews each month until you cancel.",
    expectedStatus: "subscription",
    priceKey: "monthly",
  },
  {
    id: "annual",
    title: "Annual",
    subline: "$59.99/yr · renews each year",
    ctaLabel: "Start Annual - $59.99/yr",
    statementPrefix: "Renews each year until you cancel.",
    expectedStatus: "subscription",
    priceKey: "annual",
  },
];

/**
 * Statement descriptor shown on the Paywall and Refund Policy (`TOM-43`).
 */
export const STATEMENT_DESCRIPTOR = "PADDLE.NET* STREETTHAI";

/**
 * Mandatory EU Art. 16(m) Commission model waiver copy (Paper `TOM-43`).
 */
export const EU_ART_16M_CONSENT_LABEL =
  "I hereby consent to the immediate performance of the contract and acknowledge that I will lose my right of withdrawal once the download or streaming of the digital content has begun.";

/**
 * Post-Expiry Matrix intro line above the four verbatim rows.
 */
export const POST_EXPIRY_MATRIX_INTRO =
  "After your 90-Day Pass ends, you're on Free. Your account stays active; it's deleted only after 24 months with no sign-in, with an email warning 30 days before.";

/**
 * Verbatim 4-row Post-Expiry Matrix from Paper `TOM-43` / Chapter 02.
 */
export const POST_EXPIRY_MATRIX_ROWS: readonly PostExpiryMatrixRow[] = [
  {
    title: "Your Chosen Goal Pack",
    titleNote: "(Pack 1, Pack 2, or Pack 3 Muay Thai)",
    description:
      "First 15 phrases + 5 replies stay 100% reviewable in FSRS & offline; items 16-30 pause until extension.",
  },
  {
    title: "Your Personal Captured Cards & FSRS History",
    description:
      "100% reviewable in FSRS (with kept-on-phone audio + 1-tap re-download) for as long as your account is active.",
  },
  {
    title: "Allergy & Dietary Food Builder + 15-Price Drill + Lesson 0",
    description: "100% usable & offline forever (active account).",
  },
  {
    title: "Remaining 4 Pro Packs, Full 30-Price/Street Mode, Commute Loop & New Monthly Decodes",
    description:
      "Pause cleanly on expiry; resume with zero data loss the instant you extend (early extensions stack on remaining days).",
  },
];

/**
 * Looks up the offering metadata for `planId`.
 */
export function getPaywallPlan(planId: PaywallPlanId): PaywallPlanOption {
  return paywallPlanById[planId];
}

const paywallPlanById: Record<PaywallPlanId, PaywallPlanOption> = {
  pass90d: PAYWALL_PLAN_OPTIONS[0],
  monthly: PAYWALL_PLAN_OPTIONS[1],
  annual: PAYWALL_PLAN_OPTIONS[2],
};
