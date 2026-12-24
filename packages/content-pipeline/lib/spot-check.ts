import type { SpotCheck, StudioPack } from "@streetthai/content";
import { cardsOf } from "./library-item.ts";
import type { Library } from "./library.ts";
import type { SpotCheckRecord } from "./parse/library-records.ts";
import { heardHash } from "./text-hash.ts";

/**
 * The spot-check of a pack, or null when it holds a card nobody has heard as it is now. Taking a card out
 * keeps the check, so a wrong line can leave a live build at once. So does moving a card from one
 * pack that passed to another.
 */
export function spotCheckOf(pack: StudioPack, spotChecks: Library["spotChecks"]): SpotCheck | null {
  const cards = cardsOf(pack).map(([id, card]) => [id, heardHash(card)] as const);
  const own = spotChecks[pack.id];
  if (own?.passed === false && covers([own], cards)) return resultOf(own);
  const passed = Object.values(spotChecks).filter((record) => record.passed);
  if (own === undefined || !covers(passed, cards)) return null;
  return own.passed ? resultOf(own) : null;
}

/** Records what a native speaker heard in exactly this pack. */
export function recordSpotCheck(pack: StudioPack, result: SpotCheck): SpotCheckRecord {
  const cards = Object.fromEntries(cardsOf(pack).map(([id, card]) => [id, heardHash(card)]));
  return { cards, ...result };
}

function covers(
  records: readonly SpotCheckRecord[],
  cards: readonly (readonly [string, string])[],
): boolean {
  return cards.every(([id, hash]) => records.some((record) => record.cards[id] === hash));
}

function resultOf({ passed, reviewer, date }: SpotCheckRecord): SpotCheck {
  return { passed, reviewer, date };
}
