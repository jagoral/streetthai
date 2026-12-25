import { parseStudioPack, type StudioPack } from "@streetthai/content";
import type { LibrarySource } from "./library-source.ts";
import {
  aiApprovalsSchema,
  decisionsSchema,
  nativeListSchema,
  nativeVerdictsSchema,
  reviewsSchema,
  spotChecksSchema,
  type AiApproval,
  type Decision,
  type NativeList,
  type NativeVerdict,
  type Review,
  type SpotCheckRecord,
} from "./parse/library-records.ts";
import { parseEvidence, type Evidence } from "./parse/evidence.ts";
import { secondReadsSchema, type SecondRead } from "./parse/second-reads.ts";
import { parseLibraryTexts, type LibraryTexts } from "./parse/library-texts.ts";
import { parseManifest, type Manifest } from "./parse/manifest.ts";
import { replyMeaningsSchema, type ReplyMeanings } from "./parse/reply-meanings.ts";

/** Everything known about the library at one moment. */
export interface Library {
  readonly manifest: Manifest;
  readonly texts: LibraryTexts;
  /** The packs the app has now. */
  readonly published: readonly StudioPack[];
  readonly reviews: Readonly<Record<string, readonly Review[]>>;
  /** What the second readers said, apart from the blind review. */
  readonly secondReads: Readonly<Record<string, readonly SecondRead[]>>;
  /** The checked Word Meanings of replies, by the hash of the reply. */
  readonly replyMeanings: ReplyMeanings;
  readonly nativeList: NativeList;
  readonly nativeVerdicts: readonly NativeVerdict[];
  readonly decisions: Readonly<Record<string, Decision>>;
  /** What AI decided for testers, apart from what people decided. It opens no live build. */
  readonly aiApprovals: Readonly<Record<string, AiApproval>>;
  readonly evidence: Evidence;
  readonly spotChecks: Readonly<Record<string, SpotCheckRecord>>;
}

/** Where each part of the library is committed, relative to the repository root. */
export const libraryFolder = "packages/content-pipeline/lib/data/library";
export const libraryFiles = {
  manifest: `${libraryFolder}/manifest.json`,
  reviews: `${libraryFolder}/reviews.json`,
  secondReads: `${libraryFolder}/second-reads.json`,
  replyMeanings: `${libraryFolder}/reply-meanings.json`,
  nativeList: `${libraryFolder}/native-list.json`,
  nativeVerdicts: `${libraryFolder}/native-verdicts.json`,
  decisions: `${libraryFolder}/decisions.json`,
  aiApprovals: `${libraryFolder}/ai-approvals.json`,
  evidence: `${libraryFolder}/evidence.json`,
  spotChecks: `${libraryFolder}/spot-checks.json`,
  spending: `${libraryFolder}/spending.json`,
} as const;
export const textsFolder = `${libraryFolder}/texts`;
export const packsFolder = "src/content/packs";

/** Thrown when a library file is missing, so an absent decision file never reads as an empty one. */
export class LibraryFileError extends Error {
  constructor(path: string) {
    super(`The library has no ${path}.`);
    this.name = "LibraryFileError";
  }
}

/** Thrown when two files hold a text for one item, so nobody knows which one was reviewed. */
export class DoubleTextError extends Error {
  constructor(ids: readonly string[]) {
    super(`More than one file in ${textsFolder} has a text for ${ids.join(", ")}. Keep the newer.`);
    this.name = "DoubleTextError";
  }
}

export async function readLibrary(source: LibrarySource): Promise<Library> {
  const read = async (path: string): Promise<string> => {
    const text = await source.read(path);
    if (text === undefined) throw new LibraryFileError(path);
    return text;
  };
  const readAll = async (folder: string): Promise<readonly string[]> => {
    const files = (await source.list(folder)).filter((file) => file.endsWith(".json"));
    return Promise.all(files.map((file) => read(`${folder}/${file}`)));
  };
  const [
    manifest,
    reviews,
    secondReads,
    replyMeanings,
    nativeList,
    nativeVerdicts,
    decisions,
    ai,
    evidence,
    spotChecks,
    texts,
    packs,
  ] = await Promise.all([
    read(libraryFiles.manifest),
    read(libraryFiles.reviews),
    read(libraryFiles.secondReads),
    read(libraryFiles.replyMeanings),
    read(libraryFiles.nativeList),
    read(libraryFiles.nativeVerdicts),
    read(libraryFiles.decisions),
    read(libraryFiles.aiApprovals),
    read(libraryFiles.evidence),
    read(libraryFiles.spotChecks),
    readAll(textsFolder),
    readAll(packsFolder),
  ]);
  return {
    manifest: parseManifest(manifest),
    texts: oneTextEach(texts.flatMap((topic) => [...parseLibraryTexts(topic)])),
    published: packs.map((pack) => parseStudioPack(JSON.parse(pack))),
    reviews: reviewsSchema.parse(JSON.parse(reviews)),
    secondReads: secondReadsSchema.parse(JSON.parse(secondReads)),
    replyMeanings: replyMeaningsSchema.parse(JSON.parse(replyMeanings)),
    nativeList: nativeListSchema.parse(JSON.parse(nativeList)),
    nativeVerdicts: nativeVerdictsSchema.parse(JSON.parse(nativeVerdicts)),
    decisions: decisionsSchema.parse(JSON.parse(decisions)),
    aiApprovals: aiApprovalsSchema.parse(JSON.parse(ai)),
    evidence: parseEvidence(evidence),
    spotChecks: spotChecksSchema.parse(JSON.parse(spotChecks)),
  };
}

function oneTextEach(texts: readonly (readonly [string, string])[]): LibraryTexts {
  const ids = texts.map(([id]) => id);
  const twice = ids.filter((id, index) => ids.indexOf(id) !== index);
  if (twice.length > 0) throw new DoubleTextError(twice);
  return new Map(texts);
}
