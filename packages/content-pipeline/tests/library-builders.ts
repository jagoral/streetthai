import type { StudioPack } from "@streetthai/content";
import {
  aiApprovals,
  ApprovedLibrary,
  cardLines,
  cardsOf,
  countedLine,
  libraryItems,
  nativeList,
  nativePage,
  nativeVerdicts,
  ownerDecisions,
  ownerPage,
  saidWords,
  secondReaders,
  type Library,
  type ManifestItem,
  type Topic,
} from "../index.ts";

export const day = "2027-01-05";

/** A library of one Topic whose items are the cards of `pack`, all published and none settled. */
export function libraryOf(pack: StudioPack, overrides: Partial<Library> = {}): Library {
  return {
    manifest: { topics: [topicOf(pack)] },
    texts: new Map(),
    published: [pack],
    reviews: {},
    secondReads: {},
    replyMeanings: {},
    nativeList: { seed: 1, required: {} },
    nativeVerdicts: [],
    decisions: {},
    aiApprovals: {},
    evidence: { words: {}, lines: {} },
    spotChecks: {},
    ...overrides,
  };
}

/** The Topic of the manifest that a pack was made from. */
export function topicOf({ id, topic, wordSet, ...pack }: StudioPack): Topic {
  const { title = wordSet?.title ?? "Draft", ...about } = topic ?? {};
  const { title: _title, ...set } = wordSet ?? {};
  return {
    ...topicBase,
    id,
    title,
    ...("access" in about ? { about } : {}),
    ...("endsOn" in set ? { wordSet: set } : {}),
    items: briefsOf({ id, ...pack }),
    buildUps: pack.buildUps,
  };
}

export const topicBase = {
  title: "Draft",
  nativeReads: "all",
  isTestOnly: false,
} as const;

export const fullScores = {
  meaning: 2,
  naturalness: 2,
  wordOrder: 2,
  register: 2,
  brevity: 2,
  replies: 2,
  consistency: 2,
};

/**
 * Every text of the library read by all three reviewers and found in the dictionary. The blind reviewer
 * gives each the same scores.
 */
export function reviewed(library: Library, scores = fullScores): Library {
  const reviews = libraryItems(library).flatMap(({ id, hash, card }) => {
    if (hash === undefined || card === undefined) return [];
    const replies = "replyVariants" in card ? card.replyVariants.map(() => "By the market.") : [];
    const review = {
      textHash: hash,
      backTranslation: { line: "Stop at the market.", replies },
      scores,
      problems: [],
      better: null,
      date: day,
    };
    return [[id, [...(library.reviews[id] ?? []), review]] as const];
  });
  return {
    ...secondRead(library),
    evidence: {
      words: { ...ownReadings(library), ...library.evidence.words },
      lines: { ...ownCounts(library), ...library.evidence.lines },
    },
    reviews: { ...library.reviews, ...Object.fromEntries(reviews) },
  };
}

/** Every text read by the second readers, with these marks for its main line. */
export function secondRead(
  library: Library,
  marks = "22222",
  problem: string | null = null,
): Library {
  const reads = libraryItems(library).flatMap(({ id, hash, card }) => {
    if (hash === undefined || card === undefined) return [];
    const replies = "replyVariants" in card ? card.replyVariants : [];
    const { male } = "slug" in card ? card.sentences : card.lines;
    const first = male?.thai ?? "nothing";
    const fine = { marks: "22222", first, problem: null };
    const lines = [{ marks, first, problem }, ...replies.map(() => fine)];
    const readers = Object.keys(secondReaders).map((reader) => ({
      textHash: hash,
      reader: reader === "gemini" ? ("gemini" as const) : ("street" as const),
      lines,
      date: day,
    }));
    return [[id, [...(library.secondReads[id] ?? []), ...readers]] as const];
  });
  return { ...library, secondReads: { ...library.secondReads, ...Object.fromEntries(reads) } };
}

/** Subtitles that hold no line of the library. */
function ownCounts(library: Library): Library["evidence"]["lines"] {
  const lines = libraryItems(library).flatMap(({ card }) =>
    card === undefined ? [] : cardLines(card).map(({ line }) => countedLine(line)),
  );
  return Object.fromEntries(
    lines
      .filter((line) => line !== "")
      .map((line) => [line, { whole: 0, within: 0, commonerOrder: null }]),
  );
}

/** A dictionary that spells every word as the library does. */
function ownReadings(library: Library): Library["evidence"]["words"] {
  const words = libraryItems(library).flatMap(({ card }) =>
    card === undefined ? [] : cardLines(card).flatMap(({ line }) => saidWords(line)),
  );
  return Object.fromEntries(
    words.map(({ thai, syllables }) => [
      thai,
      [syllables.map(({ soundSpelling }) => soundSpelling).join("-")],
    ]),
  );
}

export function listed(library: Library): Library {
  return { ...library, nativeList: nativeList(library) };
}

export interface NativeAnswer {
  readonly refused?: readonly string[];
  /** Items whose replies have a wrong Word Meaning. */
  readonly wrongReplies?: readonly string[];
  readonly only?: readonly string[];
  /** Items whose recordings are all wrong. The others were not heard. */
  readonly wrongClips?: readonly string[];
  /** Whether this reader leaves the Sound Spelling to somebody else. */
  readonly withoutSpelling?: boolean;
  readonly reader?: string;
}

/** The native speaker marks every item on their page, or `only` some, and refuses `refused`. */
export function read(
  library: Library,
  {
    refused = [],
    wrongReplies = [],
    only,
    wrongClips = [],
    withoutSpelling = false,
    reader = "AB",
  }: NativeAnswer = {},
): Library {
  const verdicts = nativePage(library)
    .topics.flatMap(({ items }) => items)
    .filter(({ id }) => only?.includes(id) ?? true)
    .map(({ id, textHash, lines, replyMeaningsHash: hash }) => ({
      id,
      textHash,
      replyMeanings:
        hash === null || withoutSpelling
          ? null
          : { hash, mark: wrongReplies.includes(id) ? "no" : "ok" },
      marks: {
        thai: refused.includes(id) ? "no" : "ok",
        soundSpelling: withoutSpelling ? "unread" : "ok",
        tip: "ok",
      },
      clips: wrongClips.includes(id)
        ? lines
            .flatMap(({ voices }) => voices)
            .flatMap(({ clip }) => (clip === null ? [] : [{ url: clip, mark: "no" }]))
        : [],
      note: null,
    }));
  if (verdicts.length === 0) return library;
  const exported = JSON.stringify({
    kind: "native-verdicts",
    reader,
    date: day,
    verdicts,
  });
  return { ...library, nativeVerdicts: nativeVerdicts(library, exported).verdicts };
}

/** What the review page exports when the owner says `decision` to `ids`, or to every item. */
export function decisionFile(library: Library, decision = "approve", ids?: readonly string[]) {
  return {
    kind: "owner-decisions",
    page: ownerPage(library).fingerprint,
    date: day,
    decisions: libraryItems(library)
      .filter(({ id }) => ids?.includes(id) ?? true)
      .map(({ id, hash }) => ({ id, textHash: hash ?? null, decision, note: "As agreed." })),
  };
}

export function decided(library: Library, decision = "approve", ids?: readonly string[]): Library {
  return { ...library, decisions: decide(library, decisionFile(library, decision, ids)) };
}

/** What `content:decide` does with an exported file. */
export function decide(library: Library, file: object): Library["decisions"] {
  return ownerDecisions(library, JSON.stringify(file));
}

/** A library that went through every step: reviewed, listed, read and approved. */
export function settled(library: Library): Library {
  return decided(read(listed(reviewed(library))));
}

/** A library AI approved for testers. No person read or decided anything. */
export function aiApproved(library: Library): Library {
  const ready = listed(reviewed(library));
  return { ...ready, aiApprovals: aiApprovals(ready, day) };
}

export function approvedOf(pack: StudioPack): ApprovedLibrary {
  return ApprovedLibrary.open(settled(libraryOf(pack)));
}

/** What the gate holds with its reasons, or why it refuses the whole library. */
export function gateProblems(library: Library): readonly string[] {
  try {
    return ApprovedLibrary.open(library).held.map(
      ({ id, reasons }) => `${id}: ${reasons.join(" ")}`,
    );
  } catch (error) {
    if (error instanceof Error && "problems" in error && Array.isArray(error.problems)) {
      return error.problems.map(String);
    }
    throw error;
  }
}

function briefsOf(pack: StudioPack): ManifestItem[] {
  const spoken = { situation: "In a taxi", intent: "Say it.", sentence: "statement" } as const;
  return cardsOf(pack).map(([id, card]): ManifestItem => {
    if ("slug" in card) {
      return {
        kind: "dish",
        id,
        name: card.name,
        dishKind: card.kind,
        description: card.description,
      };
    }
    if ("amount" in card) {
      return { kind: "price", id, amount: card.amount, reading: "full", situation: "At a stall" };
    }
    if (!("replyVariants" in card)) return { kind: "word", id, ...spoken };
    return {
      kind: "phrase",
      id,
      ...spoken,
      replies: card.replyVariants.length,
    };
  });
}
