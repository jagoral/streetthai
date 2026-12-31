export type { Align, Alignment, RecordingAdapters } from "./lib/adapters.ts";
export { createClipTimer, type ClipTimerOptions } from "./lib/clip-timer.ts";
export {
  creditLimit,
  CreditLimitError,
  CreditMeter,
  estimatedCredits,
  listeningPrice,
} from "./lib/credit-meter.ts";
export {
  openSpendingBook,
  RecordingInProgressError,
  type SpendingBook,
} from "./lib/spending-book.ts";
export { parseSpending } from "./lib/parse/spending.ts";
export type { Spending } from "./lib/parse/spending.ts";
export { createDraftAligner } from "./lib/draft-aligner.ts";
export { briefedItem, briefedItems, type BriefedItem } from "./lib/briefed-items.ts";
export { checkDish, checkPhrase, checkPrice, checkWord, type Check } from "./lib/check-item.ts";
export { deskDir, draftDir, packFile, repoRoot, writeJson } from "./lib/draft.ts";
export {
  createElevenLabsAligner,
  createElevenLabsSpeaker,
  createElevenLabsTranscriber,
  ElevenLabsError,
  voiceIds,
} from "./lib/elevenlabs.ts";
export { storeLibraryTexts, storeReplyMeanings } from "./lib/library-files.ts";
export { limited } from "./lib/limit.ts";
export { soundRate, type ReadSound } from "./lib/loudness.ts";
export {
  aiVoiceTags,
  createCutter,
  createMaster,
  createSoundReader,
  type RunFfmpeg,
} from "./lib/mastering.ts";
export { parseItemReport, type EarlierReport } from "./lib/parse/item-report.ts";
export { maxFailedReviews, missingTexts, UnknownItemError } from "./lib/missing-texts.ts";
export {
  formatLibraryTexts,
  parseLibraryTexts,
  type LibraryTexts,
} from "./lib/parse/library-texts.ts";
export { LoudnessReportError } from "./lib/parse/loudness.ts";
export {
  recordPack,
  type ItemReport,
  type RecordedPack,
  type RecordingRequest,
} from "./lib/record-pack.ts";
export { mostRetakes } from "./lib/retake.ts";
export { reuseClips } from "./lib/reuse-clips.ts";
export { publishPack, PublishError, type PublishAdapters, type UploadClip } from "./lib/publish.ts";
export { createR2Uploader, type R2Options } from "./lib/r2.ts";
export { PipelineSetupError, requiredEnv } from "./lib/required-env.ts";
export { soundSpellingProblems } from "./lib/sound-spelling.ts";
export { ClipDownloadError, clipReader } from "./lib/read-clip.ts";
export { numberReadings } from "./lib/thai-number.ts";
export { cardLines, type LibraryCard, type NamedLine } from "./lib/map-lines.ts";
export { ClipTimingError, timeClips, type TimingAdapters } from "./lib/timing.ts";
export { saysTheSame } from "./lib/transcript.ts";
export {
  askWriters,
  clearAnswered,
  maxWriterAttempts,
  takeAnswers,
  type AskedItems,
  type TakenAnswers,
  type WriterDesk,
  type WriterReasons,
} from "./lib/writer-desk.ts";
export {
  cardToneMismatches,
  toneMismatches,
  type ToneLine,
  type ToneMismatch,
} from "./lib/tone-check.ts";
export { fixedToneExceptions, type ToneException } from "./lib/data/tone-rules.ts";
export { beforeTheMap, manifestOfMap } from "./lib/map-manifest.ts";
export {
  ManifestError,
  parseManifest,
  type DishBrief,
  type Manifest,
  type ManifestItem,
  type PhraseBrief,
  type PriceBrief,
  type Topic,
  type WordBrief,
} from "./lib/parse/manifest.ts";
export {
  DoubleTextError,
  LibraryFileError,
  libraryFiles,
  readLibrary,
  textsFolder,
  type Library,
} from "./lib/library.ts";
export { mergedMain, workingCopy, type LibrarySource } from "./lib/library-source.ts";
export { cardsOf, libraryItems, refusedCards, type LibraryItem } from "./lib/library-item.ts";
export { missingFromNativeList, nativeList } from "./lib/native-list.ts";
export {
  ApprovedLibrary,
  approvedOnMain,
  RecordingRefusedError,
  type HeldItem,
  UnknownTopicError,
} from "./lib/recording-gate.ts";
export {
  recordTopic,
  type RecordedTopic,
  type Recorder,
  type RecordingRun,
} from "./lib/record-library.ts";
export { readLines } from "./lib/read-lines.ts";
export { gatherEvidence, type EvidenceSources } from "./lib/gather-evidence.ts";
export { secondReaders, secondReadRules } from "./lib/data/second-readers.ts";
export {
  linesToRead,
  SharedCodeError,
  takeSecondReads,
  type LineToRead,
} from "./lib/second-reads.ts";
export { saidWords, type SaidWord } from "./lib/said-words.ts";
export { countedLine, evidenceDoubts } from "./lib/word-evidence.ts";
export type { Evidence } from "./lib/parse/evidence.ts";
export { aiApprovals } from "./lib/ai-approvals.ts";
export { toneEvidence } from "./lib/data/tone-evidence.ts";
export { listeningDoubts } from "./lib/data/listening-doubts.ts";
export { nativeDoubts } from "./lib/data/native-doubts.ts";
export { safetyDoubts } from "./lib/safety.ts";
export { nativePage } from "./lib/native-page-data.ts";
export { ownerPage } from "./lib/review-page-data.ts";
export {
  askReviewer,
  clearReviews,
  takeReviews,
  type ReviewRequests,
  type TakenReviews,
} from "./lib/reviewer-desk.ts";
export {
  indexFile,
  missingFromApp,
  publishedIndex,
  unlisted,
  writeIndex,
} from "./lib/library-index.ts";
export {
  liveDoubts,
  recordSpotCheck,
  SpotCheckRefusedError,
  spotCheckOf,
} from "./lib/spot-check.ts";
export { accessChanges, LostCardError, refreshedPacks, waitingCuts } from "./lib/topic-packs.ts";
export { confirmedNotes, cultureNoteHash, StaleConfirmationError } from "./lib/culture-notes.ts";
export { cuesOf } from "./lib/cues.ts";
export { goodToKnowOf } from "./lib/good-to-know.ts";
export {
  chatCuts,
  nativeVerdicts,
  ownerDecisions,
  refusedClips,
  type NativeAnswers,
} from "./lib/verdicts.ts";
export {
  aiApprovalsSchema,
  decisionsSchema,
  ExportRefusedError,
} from "./lib/parse/library-records.ts";
export { secondReadsSchema } from "./lib/parse/second-reads.ts";
export {
  repliesWithoutMeanings,
  replyHash,
  storedMeanings,
  type OpenReply,
} from "./lib/reply-meanings.ts";
export { deskOfReplies } from "./lib/reply-desk.ts";
export type { ReplyMeanings } from "./lib/parse/reply-meanings.ts";
