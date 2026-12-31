import type { SpotCheck, StudioPack } from "@streetthai/content";
import {
  cardsOf,
  isFullyRead,
  nativeRefuses,
  nativeVerdictOn,
  refusedCards,
} from "./library-item.ts";
import type { Library } from "./library.ts";
import { cardLines, type LibraryCard } from "./map-lines.ts";
import { nativeList } from "./native-list.ts";
import type { SpotCheckRecord } from "./parse/library-records.ts";
import { replyReadOf } from "./reply-reads.ts";
import { heardHash, textHash } from "./text-hash.ts";
import { refusedClips } from "./verdicts.ts";

/**
 * The spot-check of a pack, or null when it holds a card nobody has heard as it is now. Taking a card out
 * keeps the check, so a wrong line can leave a live build at once. So does moving a card from one
 * pack that passed to another. A later Hold or Change of the owner closes nothing that is live. New Word
 * Meanings of a reply do, until the native speaker has read them, because nobody hears those.
 */
export function spotCheckOf(
  pack: StudioPack,
  { spotChecks, nativeVerdicts }: Pick<Library, "spotChecks" | "nativeVerdicts">,
): SpotCheck | null {
  const cards = cardsOf(pack).map(([id, card]) => [id, heardHash(card)] as const);
  const own = spotChecks[pack.id];
  if (own?.passed === false && covers([own], cards)) return resultOf(own);
  const passed = Object.values(spotChecks).filter((record) => record.passed);
  if (own?.passed !== true || !covers(passed, cards)) return null;
  if (replyDoubts(pack, nativeVerdicts).length > 0) return null;
  return resultOf(own);
}

/**
 * What people have not done yet for the texts of a pack: the owner approves each one, and the native
 * speaker reads those on their list, and the Word Meanings of every reply. An AI approval stands in for
 * neither.
 */
export function liveDoubts(pack: StudioPack, library: Library): readonly string[] {
  const { required } = nativeList(library);
  const refused = refusedCards(library);
  const wrongClips = refusedClips(library.nativeVerdicts);
  const doubts = cardsOf(pack).flatMap(([id, card]) => {
    const hash = textHash(card);
    const decision = library.decisions[id];
    const verdict = nativeVerdictOn(library.nativeVerdicts, id, hash);
    const mustBeRead =
      required[id] !== undefined ||
      library.nativeVerdicts.some((each) => each.id === id && nativeRefuses(each));
    const isApproved = decision?.decision === "approve" && decision.textHash === hash;
    return [
      ...(isApproved ? [] : [`${id} is not approved by the owner in this text.`]),
      ...(refused.has(id) || (verdict !== undefined && nativeRefuses(verdict))
        ? [`${id} was refused by the native speaker.`]
        : []),
      ...(clipsOf(card).some((url) => wrongClips.has(url))
        ? [`${id} has a recording that the native speaker refused.`]
        : []),
      ...((verdict === undefined || !isFullyRead(verdict)) && mustBeRead
        ? [`${id} must be read by the native speaker, and is unread.`]
        : []),
    ];
  });
  return [...doubts, ...replyDoubts(pack, library.nativeVerdicts)];
}

/** Thrown when somebody records a pass for texts that only AI approved, or that were not read. */
export class SpotCheckRefusedError extends Error {
  readonly problems: readonly string[];

  constructor(id: string, problems: readonly string[]) {
    super(`${id} cannot pass yet:\n${problems.map((problem) => `  - ${problem}`).join("\n")}`);
    this.name = "SpotCheckRefusedError";
    this.problems = problems;
  }
}

/**
 * Records what a native speaker heard in exactly this pack. A pass opens the pack for strangers, so it
 * is refused while `liveDoubts` has any. This is the only code that makes one.
 */
export function recordSpotCheck(
  pack: StudioPack,
  library: Library,
  result: SpotCheck,
): SpotCheckRecord {
  const doubts = result.passed ? liveDoubts(pack, library) : [];
  if (doubts.length > 0) throw new SpotCheckRefusedError(pack.id, doubts);
  const cards = Object.fromEntries(cardsOf(pack).map(([id, card]) => [id, heardHash(card)]));
  return { cards, ...result };
}

function replyDoubts(
  pack: StudioPack,
  nativeVerdicts: Library["nativeVerdicts"],
): readonly string[] {
  return cardsOf(pack).flatMap(([id, card]) => {
    switch (replyReadOf(id, card, nativeVerdicts)) {
      case "unread":
        return [`${id} has Word Meanings in its replies that the native speaker has not read.`];
      case "refused":
        return [`${id} has Word Meanings in its replies that the native speaker refused.`];
      case "good":
      case "nothing to read":
        return [];
    }
  });
}

function clipsOf(card: LibraryCard): readonly string[] {
  return cardLines(card).flatMap(({ line }) => (line.clip === undefined ? [] : [line.clip.url]));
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
