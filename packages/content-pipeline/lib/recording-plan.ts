import type { StudioPack, Voice } from "@streetthai/content";
import {
  clipsToSpeak,
  creditLimit,
  creditsOf,
  estimatedCredits,
  speechCredits,
} from "./credit-meter.ts";
import { cardsOf } from "./library-item.ts";
import { cardLines } from "./map-lines.ts";
import type { EarlierReport } from "./parse/item-report.ts";
import type { Spending } from "./parse/spending.ts";

/** What a Topic that is recorded in order leaves under the limit, for takes that do not pass. */
export const keptForSecondTakes = 100;

/** An item with a line that still has to be spoken. */
export interface PlannedItem {
  readonly id: string;
  readonly voices: readonly Voice[];
  readonly credits: number;
}

/** What one run records, before it costs anything. */
export interface RecordingPlan {
  /** Every item of the run, those included that have all their clips. */
  readonly ids: readonly string[];
  /** The items that are spoken, in their order. */
  readonly spoken: readonly PlannedItem[];
  /** The items that no longer fit, in their order. Another run records them once there are credits. */
  readonly later: readonly PlannedItem[];
  /** What the run will cost, the times of the clips included. */
  readonly estimated: number;
}

interface PlanRequest {
  readonly pack: StudioPack;
  readonly spent: Spending;
  readonly earlierReports: readonly EarlierReport[];
  /** Whether to stop at the first item that no longer fits, instead of planning all of them. */
  readonly inOrder: boolean;
}

export async function planRecording({
  pack,
  spent,
  earlierReports,
  inOrder,
}: PlanRequest): Promise<RecordingPlan> {
  const isMissing = clipsToSpeak(earlierReports);
  const missing = cardsOf(pack).flatMap(([id, card]): PlannedItem[] => {
    const lines = cardLines(card).filter(isMissing);
    if (lines.length === 0) return [];
    const credits = Math.ceil(
      speechCredits(
        lines.map(({ line }) => line.thai),
        spent,
      ),
    );
    return [{ id, voices: lines.map(({ voice }) => voice), credits }];
  });
  let left = creditLimit - creditsOf(spent) - keptForSecondTakes;
  const end = missing.findIndex(({ credits }) => {
    left -= credits;
    return inOrder && left < 0;
  });
  const spoken = end === -1 ? missing : missing.slice(0, end);
  const later = missing.slice(spoken.length);
  const waits = new Set(later.map(({ id }) => id));
  const ids = cardsOf(pack)
    .map(([id]) => id)
    .filter((id) => !waits.has(id));
  const estimated = await estimatedCredits(onlyItems(pack, ids), spent, earlierReports);
  return { ids, spoken, later, estimated };
}

/** A pack with only some of its items, or the whole pack when nobody names any. */
export function onlyItems(pack: StudioPack, only: readonly string[] | undefined): StudioPack {
  if (only === undefined) return pack;
  return {
    ...pack,
    phrases: pack.phrases.filter(({ id }) => only.includes(id)),
    prices: pack.prices.filter(({ id }) => only.includes(id)),
    dishes: pack.dishes.filter(({ slug }) => only.includes(slug)),
    words: pack.words.filter(({ id }) => only.includes(id)),
  };
}
