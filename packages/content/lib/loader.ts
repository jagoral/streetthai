import type { Dish, PhraseCard, PriceItem, ReviewStatus, StudioPack } from "./schema.ts";
import { committedPacks } from "./packs.ts";

export const buildModes = ["internal", "user-testing", "live"] as const;

export type BuildMode = (typeof buildModes)[number];

export interface ThinSliceContent {
  readonly phrases: readonly PhraseCard[];
  readonly prices: readonly PriceItem[];
  readonly dishes: readonly Dish[];
}

/**
 * Loads the thin-slice content a build may show (ADR-0009). `internal` loads
 * every Studio Pack and status, `placeholder` included, for internal UI work
 * and tests. `user-testing` loads `generated` and `audited` items from Studio
 * Packs that passed the automated checks. `live` loads them only from Studio
 * Packs whose native spot-check passed.
 */
export function loadContent(
  mode: BuildMode,
  packs: readonly StudioPack[] = committedPacks,
): ThinSliceContent {
  const admitted = packs.filter((pack) => admitsPack(mode, pack));
  const visible = <T extends Reviewed>(item: T): boolean => admitsStatus(mode, item.status);
  return {
    phrases: admitted.flatMap((pack) => pack.phrases).filter(visible),
    prices: admitted.flatMap((pack) => pack.prices).filter(visible),
    dishes: admitted.flatMap((pack) => pack.dishes).filter(visible),
  };
}

interface Reviewed {
  readonly status: ReviewStatus;
}

function admitsPack(mode: BuildMode, pack: StudioPack): boolean {
  switch (mode) {
    case "internal":
      return true;
    case "user-testing":
      return pack.automatedChecksPassed;
    case "live":
      return pack.automatedChecksPassed && pack.spotCheck?.passed === true;
  }
}

function admitsStatus(mode: BuildMode, status: ReviewStatus): boolean {
  return mode === "internal" || status !== "placeholder";
}
