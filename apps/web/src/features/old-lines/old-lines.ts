import {
  conversationCountries,
  conversationPhrases,
  conversationTopic,
  helloTopic,
  currentPhraseId,
  moreConversationCountries,
  moreConversationOccupations,
  type ContentCatalog,
  type PhraseAccess,
} from "@streetthai/content";
import { metIds } from "../topics/opened-phrases.ts";
import type { Places } from "../topics/places.ts";
import type { MetDays, MetDaysStore } from "../met-days/met-days.ts";

export interface OldLinesQuestion {
  readonly content: Pick<ContentCatalog, "phrases" | "topics">;
  readonly metDays: Pick<MetDaysStore, "read" | "today" | "yesterday" | "daysAway">;
  readonly places: Places;
  /** Without it no line of a paid Topic comes back. */
  readonly hasPaidAccess: boolean;
  /** The ids of the lines that stand on the screen anyway. */
  readonly except?: readonly string[];
}

/** A line that comes back. */
export type OldLine = OldPhrase | OldWord;

export interface OldPhrase extends OldLineBase {
  readonly kind: "phrase";
  readonly meaning: string;
}

/**
 * The country or the job that the Learner named in the first conversation, such as "I'm from Canada." It has no
 * page.
 */
export interface OldWord extends OldLineBase {
  readonly kind: "word";
  /** The Topic that holds its card, among the `words` of `loadTopic`. */
  readonly topicId: string;
}

interface OldLineBase {
  readonly id: string;
  /** Whether it belongs to getting to know people: the first conversation, or the Topic that opens it. */
  readonly isConversation: boolean;
  /** `unknown` for one that was met before the device kept days. */
  readonly lastMet: "yesterday" | "earlier" | "unknown";
  /** On how many days it was met, and the last of them, which is empty when nobody knows it. */
  readonly met: MetDays;
}

export interface OldLines {
  /**
   * Every line to bring back today, the first one first: those met on the fewest days, then those met the longest
   * ago, then as they were learned. The order stays the same all day. One that is heard again leaves it until
   * tomorrow.
   */
  readonly due: readonly OldLine[];
  /** How many old lines the Learner has already heard again today. */
  readonly heardToday: number;
  /** How many days ago the Learner was last here before today, or `undefined` when nobody knows. */
  readonly daysAway: number | undefined;
}

/** Which lines should come back today, and in which order. How many of them it shows is up to the screen. */
export function oldLines({
  content,
  metDays,
  places,
  hasPaidAccess,
  except = [],
}: OldLinesQuestion): OldLines {
  const [today, yesterday] = [metDays.today(), metDays.yesterday()];
  const known = new Map([...metDays.read()].map(([id, met]) => [currentPhraseId(id), met]));
  const library = linesOf(content);
  const met = [...new Set([...known.keys(), ...metIds(places)])].flatMap((id) => {
    const line = library.get(id);
    return line === undefined ? [] : [{ ...line, ...(known.get(id) ?? { days: 1, last: "" }) }];
  });
  const due = met
    .filter(({ last }) => last < today)
    .filter(({ line, access }) => !except.includes(line.id) && (hasPaidAccess || access === "free"))
    .toSorted((one, other) => one.days - other.days || compare(one.last, other.last))
    .map(({ line, days, last }): OldLine => {
      const lastMet = last === yesterday ? "yesterday" : last === "" ? "unknown" : "earlier";
      return { ...line, lastMet, met: { days, last } };
    });
  return {
    due,
    heardToday: met.filter(({ days, last }) => last >= today && days > 1).length,
    daysAway: metDays.daysAway(),
  };
}

interface KnownLine {
  readonly line: Omit<OldPhrase, "lastMet" | "met"> | Omit<OldWord, "lastMet" | "met">;
  readonly access: PhraseAccess;
}

function linesOf({ phrases, topics }: OldLinesQuestion["content"]): Map<string, KnownLine> {
  const words = topics.flatMap(({ id: topicId, access }) =>
    (wordsOfTalk.get(topicId) ?? []).map((id): [string, KnownLine] => [
      id,
      { line: { kind: "word", id, topicId, isConversation: true }, access },
    ]),
  );
  const inConversation = new Set<string>(Object.values(conversationPhrases));
  const said = phrases.map(({ id, meaning, access, topicId }): [string, KnownLine] => {
    const isConversation = topicId === conversationTopic || inConversation.has(id);
    return [id, { line: { kind: "phrase", id, meaning, isConversation }, access }];
  });
  return new Map([...words, ...said]);
}

/** The lines of the talk with Bee that are words of a Topic and have no page. */
const wordsOfTalk = new Map<string, readonly string[]>([
  [helloTopic, [...conversationCountries, ...moreConversationCountries]],
  [conversationTopic, moreConversationOccupations],
]);

function compare(one: string, other: string): number {
  if (one === other) return 0;
  return one < other ? -1 : 1;
}
