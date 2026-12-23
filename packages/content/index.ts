export {
  buildModes,
  createContentCatalog,
  InvalidBuildModeError,
  packEntriesFrom,
  parseBuildMode,
  type BuildMode,
  type ContentCatalog,
  type PackCounts,
  type PackSummary,
} from "./lib/loader.ts";
export { particleScript } from "./lib/data/particles.ts";
export type { PackEntry } from "./lib/packs.ts";
export { parseStudioPack, StudioPackError } from "./lib/parse/studio-pack.ts";
export {
  clipSchema,
  clipSources,
  clipTimingSchema,
  dishSchema,
  dishSentenceSchema,
  particles,
  particlesByVoice,
  phraseCardSchema,
  phraseLineSchema,
  priceItemSchema,
  replyVariantSchema,
  reviewStatuses,
  spotCheckSchema,
  studioPackSchema,
  syllableSchema,
  vendorLineSchema,
  voices,
  type Clip,
  type ClipSource,
  type ClipTiming,
  type Dish,
  type DishSentence,
  type Particle,
  type PhraseCard,
  type PhraseLine,
  type PriceItem,
  type ReplyVariant,
  type ReviewStatus,
  type SpotCheck,
  type StudioPack,
  type Syllable,
  type VendorLine,
  type Voice,
} from "./lib/schema.ts";
export {
  syllableAt,
  type ClipTime,
  type SpokenLine,
  type SyllableMoment,
} from "./lib/syllable-timing.ts";
export {
  SyllableSplitError,
  thaiSyllables,
  writeOutRepeats,
  type ThaiSpan,
  type WrittenOut,
} from "./lib/thai-syllables.ts";
export { thaiWords, type WrittenLine } from "./lib/thai-words.ts";
