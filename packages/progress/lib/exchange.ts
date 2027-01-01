import { decideChoice } from "./choices.ts";
import { joinChecks } from "./line-checks.ts";
import { acceptedDays, isAcceptedDay, joinMetLines, type Day, type MetLine } from "./met-lines.ts";
import { acceptedOffer, joinOffers } from "./offers.ts";
import {
  nameOf,
  type HeldEntry,
  type HeldProgress,
  type ProgressAnswer,
  type ReadRequest,
  type SentEntry,
} from "./parse/entries.ts";
import { joinPhrases } from "./phrases.ts";
import { isSameEntry } from "./same.ts";
import { joinSaves } from "./saves.ts";

/** So many entries one Learner can have. */
export const maxHeldEntries = 5_000;

/** The account before and after an exchange. */
export interface AccountProgress extends HeldProgress {
  readonly version: number;
}

/** What an exchange leads to. */
export interface ExchangeResult {
  /** The same object when nothing changed. */
  readonly account: AccountProgress;
  readonly answer: ProgressAnswer;
}

/** An account that nobody has sent anything to. */
export const emptyAccount: AccountProgress = { version: 0, entries: new Map(), others: new Map() };

/**
 * Joins what a device sent with what the account holds. The same request again changes nothing. An entry with a
 * day from a wrong clock loses that day alone, and the checks of a line lose none: such a day counts once it has come.
 * A full account takes no new entries, but those that it holds, removals too, still change. Nothing is written beside an
 * entry that this server cannot read.
 */
export function exchangeProgress(
  account: AccountProgress,
  { since, entries: sent, unreadable }: ReadRequest,
  today: Day,
): ExchangeResult {
  const entries = new Map(account.entries);
  const taken = new Set<string>();
  let refused = unreadable;
  let isChanged = false;
  for (const entry of sent) {
    const name = nameOf(entry);
    const held = entries.get(name);
    const joined =
      account.others.has(name) ||
      (held === undefined && entries.size + account.others.size >= maxHeldEntries)
        ? undefined
        : joinEntry(held, entry, today);
    if (joined === undefined) {
      refused += 1;
      continue;
    }
    taken.add(name);
    if (held !== undefined && isSameEntry(held, joined)) continue;
    entries.set(name, joined);
    isChanged = true;
  }
  const next = isChanged ? { ...account, entries, version: account.version + 1 } : account;
  const all = [...next.entries];
  return {
    account: next,
    answer: {
      version: next.version,
      entries: all.flatMap(([name, entry]) =>
        since !== account.version || taken.has(name) ? entry : [],
      ),
      others: since === account.version ? [] : [...account.others.values()],
      refused,
      isFull: all.length + account.others.size >= maxHeldEntries,
    },
  };
}

/** The entry that holds both, or `undefined` when nothing of the sent one can be taken. */
export function joinEntry(
  held: HeldEntry | undefined,
  sent: SentEntry,
  today: Day,
): HeldEntry | undefined {
  switch (sent.kind) {
    case "phrase": {
      const isWrong = sent.openedOn !== null && !isAcceptedDay(sent.openedOn, today);
      const accepted = isWrong ? { ...sent, openedOn: null } : sent;
      if (held?.kind !== "phrase") return accepted;
      const joined = joinPhrases(new Map([[sent.id, held]]), new Map([[sent.id, accepted]]));
      return { kind: sent.kind, id: sent.id, ...(joined.get(sent.id) ?? held) };
    }
    case "line": {
      const accepted = toLine(sent, today);
      const line = joinMetLines(held?.kind === "line" ? toLine(held, today) : accepted, accepted);
      const before = [...line.before].map(([area, days]) => ({ area, ...days }));
      return {
        kind: sent.kind,
        id: sent.id,
        days: [...line.days],
        before: before.toSorted(mostFirst).slice(0, maxAreas),
      };
    }
    case "checks": {
      const line = joinChecks(held?.kind === "checks" ? held : sent, sent);
      return { kind: sent.kind, id: sent.id, ...line };
    }
    case "save":
      return held?.kind === "save" ? { ...sent, ...joinSaves([held], [sent])[0] } : sent;
    case "offer": {
      const accepted = acceptedOffer(sent, today);
      if (accepted === undefined) return undefined;
      const offer = held?.kind === "offer" ? joinOffers(held, accepted) : accepted;
      return {
        kind: sent.kind,
        day: offer.day,
        area: offer.area,
        lines: [...offer.lines],
        until: offer.until,
        passed: [...new Set(offer.passed)].toSorted().slice(0, maxPassed),
      };
    }
    case "mark":
      return sent;
    case "choice": {
      const { value, version, area, number } = decideChoice(
        held?.kind === "choice" ? held : undefined,
        sent,
      );
      return { kind: sent.kind, id: sent.id, value, area, number, version };
    }
  }
}

type LineEntry = Extract<HeldEntry, { kind: "line" }>;
type AreaDays = LineEntry["before"][number];

const maxAreas = 10;
/** What six devices leave behind on one day when each offers 20 phrases. */
const maxPassed = 120;

function toLine({ days, before }: LineEntry, today: Day): MetLine {
  return {
    days: acceptedDays(days, today),
    before: new Map(
      before.map(({ area, count, last }) => [
        area,
        { count, last: last === null || isAcceptedDay(last, today) ? last : null },
      ]),
    ),
  };
}

function mostFirst(one: AreaDays, other: AreaDays): number {
  return other.count - one.count || (one.area < other.area ? -1 : 1);
}
