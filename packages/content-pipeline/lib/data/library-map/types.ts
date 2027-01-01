import type { CultureNote, PhraseAccess } from "@streetthai/content";
import type { NewVerbLine } from "@streetthai/content/verb-lines";
import type { Tone } from "@streetthai/ui";
import type { PhraseBrief } from "../../parse/manifest.ts";
import type { people } from "./people.ts";
import type { talkPeople } from "./talk-people.ts";
import type { verbFamilies } from "./verb-families.ts";

/** One phrase to record, described in English only. */
export interface MapPhrase {
  readonly id: string;
  readonly meaning: string;
  /** The id of the simple phrase for the same need. This one is longer or more polite and comes after it. */
  readonly fullerVersionOf?: string;
  /** The brief for the Thai writer, in the role `PhraseBrief.intent` plays for the thin slice. */
  readonly intent: string;
  /** What a reviewer found, so that the next version avoids it. Only the writer reads it. */
  readonly hint?: string;
  /** Decides `kâ` or `ká` on the female line. */
  readonly sentence: PhraseBrief["sentence"];
  readonly to: PersonId;
  readonly verbs: readonly VerbFamily[];
  /** `word-for-word`: a literal translation goes wrong. `register`: it can offend or mislead. */
  readonly warnings: readonly ("word-for-word" | "register")[];
  /** At most two, and none for a reaction. */
  readonly replies: readonly string[];
  /**
   * The moment to say it, for every reaction and for a phrase whose English leaves its moment open. Only a
   * reaction gives it to the writer: beside replies it is no part of the text that somebody approves.
   */
  readonly cue?: string;
  /** How locals use the line, for the tip. A native speaker confirms it first. */
  readonly localUse?: string;
  /** One interesting fact beside the phrase, for a few phrases only. Never about an allergy. */
  readonly goodToKnow?: MapGoodToKnow;
  /** What a Learner swaps in for a fixed example. */
  readonly swapIn?: string;
  /** The same line with another word in it, such as another country. Each has its own clip, and none is a phrase of the Topic. */
  readonly variants?: readonly MapWord[];
  /** Other short lines for the same moment. Each has its own clip, and none is a phrase of the Topic. */
  readonly moreLines?: MapMoreLines;
}

export interface MapMoreLines {
  /** Where all of them are said. */
  readonly situation: string;
  /** They wish for a taste, and the brief says so. */
  readonly onlyTaste?: true;
  readonly lines: readonly MapMoreLine[];
}

export interface MapMoreLine extends MapWord {
  readonly intent: string;
}

export interface MapScene {
  readonly id: string;
  readonly title: string;
  readonly phrases: readonly MapPhrase[];
}

/** A claim about Thai manners. Learners see it only once a native speaker confirmed this text. */
export interface MapCultureNote extends CultureNote {
  readonly confirmed?: ConfirmedNote;
}

export interface ConfirmedNote {
  readonly reviewer: string;
  readonly date: string;
  /** The `cultureNoteHash` of the text they read, so an edited note is a claim again. */
  readonly textHash: string;
}

/** A note beside a phrase. Testers see it once it is confirmed, and everybody else once a native speaker did it. */
export interface MapGoodToKnow extends CultureNote {
  /** What somebody has read for its facts. */
  readonly sources: readonly [ReadSource, ...ReadSource[]];
  readonly confirmed?: ConfirmedNote | AiConfirmedNote;
}

export interface ReadSource {
  readonly url: string;
  /** The day it was read. */
  readonly read: string;
}

/** Two models of different companies found no serious doubt, each without the answer of the other (ADR-0009). */
export interface AiConfirmedNote {
  readonly aiReaders: readonly [string, string];
  readonly date: string;
  /** The `cultureNoteHash` of the text they read. */
  readonly textHash: string;
}

/** An item the owner is asked to hold or cut, because its text cannot be made good enough. */
export interface Proposal {
  readonly id: string;
  readonly decision: "Hold" | "Cut";
  readonly reason: string;
}

export interface MapTopic {
  readonly id: string;
  readonly title: string;
  readonly access: PhraseAccess;
  /** When it happens in the one day the library tells. */
  readonly time: string;
  /** Completes "After this you can". */
  readonly promise: string;
  /** The phrase most Learners will know the Topic by. Its strokes stand for the Topic in a list. */
  readonly bestKnown: string;
  readonly story: string;
  /**
   * What Home says once the Topic is finished, as one sentence that begins with "You can". It names only what
   * the phrases of the Topic teach.
   */
  readonly canSay?: string;
  /** Claims until a native speaker confirms them. */
  readonly cultureNotes: readonly MapCultureNote[];
  readonly scenes: readonly MapScene[];
}

export type ExistingPhraseVerdict = KeptPhrase | ChangedPhrase | ReplacedPhrase;

/** From one verb to a full phrase. The last step is always a phrase of the map. */
export interface MapBuildUp {
  readonly verb: VerbFamily;
  readonly steps: readonly (MapWord | PhraseStep)[];
}

export interface MapWord {
  readonly id: string;
  readonly meaning: string;
}

export interface PhraseStep {
  readonly phraseId: string;
}

export interface MapWordSet {
  readonly id: string;
  readonly title: string;
  /** The phrase after the last word. Its Topic is where Learners find the set, so moving it moves the set. */
  readonly endsOnPhraseId: string;
  /** The id of the easier set whose words this one puts together. Learners must meet that one first. */
  readonly buildsOn?: string;
  /** Why the set is free although its phrase needs the Thailand Pass: the word of the owner. */
  readonly freeBy?: OwnerAnswer;
  readonly note?: string;
  readonly words: readonly MapWord[];
}

/** What the owner answered in a chat, in their exact words. */
export interface OwnerAnswer {
  readonly date: string;
  readonly thread: string;
  readonly question: string;
  readonly answer: string;
}

export interface NewCoreWord extends MapWord {
  /** Set only where the library already spells the word. */
  readonly soundSpelling?: string;
  /** Which Thai word it is, for the writer. */
  readonly note: string;
}

export interface CoreLine extends MapWord, Pick<NewVerbLine, "sentence" | "situation" | "intent"> {
  /** Words that go together, such as "iced coffee", and no whole sentence. */
  readonly isPiece?: true;
}

/** A line of a talk. Without `saidBy` the Learner says it, in the voice they chose. */
export interface MapTalkLine extends Omit<CoreLine, "isPiece"> {
  /** Who says it. One or more people of one voice make it a line of that voice alone. */
  readonly saidBy?: readonly [TalkPersonId, ...TalkPersonId[]];
  /** The speaker knows the listener well enough to end the line without a polite word. */
  readonly leavesOutPoliteWord?: true;
  readonly hint?: string;
  /** The wording that readers of everyday Thai liked best, in Sound Spelling. The writer may know a better one. */
  readonly readersLiked: string;
}

/** The same kinds as a `VerbUseSource` has, and a word that the library has anyway. */
export type CoreUse =
  | { readonly line: string }
  | { readonly phrase: string }
  | { readonly word: string }
  | { readonly answer: string; readonly to: string };

export interface IntroWord extends MapWord {
  readonly screen: string;
  readonly soundSpelling: string;
}

export interface ToneItem extends MapWord {
  readonly group: number;
  readonly tone: Tone;
  /** Set only where the repo already spells the word. */
  readonly soundSpelling?: string;
}

export type PersonId = keyof typeof people;

export type TalkPersonId = keyof typeof talkPeople;

export type VerbFamily = keyof typeof verbFamilies;

interface KeptPhrase {
  readonly id: string;
  readonly verdict: "keep";
  readonly reason: string;
}

interface ChangedPhrase {
  readonly id: string;
  readonly verdict: "change";
  readonly before: string;
  readonly reason: string;
}

interface ReplacedPhrase {
  readonly id: string;
  readonly verdict: "replace";
  readonly before: string;
  readonly replacedBy: string;
  /** Set for a wrong line: once cut, it goes without waiting for its replacement. */
  readonly leavesAtOnce?: true;
  readonly reason: string;
}
