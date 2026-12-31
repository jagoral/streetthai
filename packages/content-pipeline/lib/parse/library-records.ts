import { z } from "zod";
import { tones } from "@streetthai/ui";

/** What the blind reviewer scores from 0 to 2, in the order of the review request. */
export const reviewCriteria = [
  "meaning",
  "naturalness",
  "wordOrder",
  "register",
  "brevity",
  "replies",
  "consistency",
] as const;

/** The parts of an item the native speaker marks separately. */
export const nativeParts = ["thai", "soundSpelling", "tip"] as const;

/** What the native speaker can say to each part. */
export const nativeMarkKinds = ["ok", "no"] as const;

/** Many people who speak Thai cannot read Sound Spelling. They leave it unread, and somebody else reads it. */
export const spellingMarkKinds = [...nativeMarkKinds, "unread"] as const;

/** What the owner can say about an item. `change` asks for a new text, with a note. */
export const decisionKinds = ["approve", "hold", "change", "cut"] as const;

/** What the AI approval says about an item. There is no Change or Cut: only the owner says those. */
export const aiVerdicts = ["approve", "hold"] as const;

/** How likely an item is wrong, for the order in which the native speaker reads. */
export const riskLevels = ["low", "medium", "high"] as const;

const twice = "An item is there twice.";

const hash = z.string().regex(/^[0-9a-f]{64}$/);
const id = z.string().min(1);
const text = z.string().trim().min(1);
const date = z.iso.date();
const score = z.number().int().min(0).max(2);

const scoresSchema = z.strictObject({
  meaning: score,
  naturalness: score,
  wordOrder: score,
  register: score,
  brevity: score,
  replies: score,
  consistency: score,
}) satisfies z.ZodType<Record<(typeof reviewCriteria)[number], number>>;

const reviewAnswer = {
  scores: scoresSchema,
  problems: z.array(text).readonly(),
  /** The line the reviewer would say instead, for the next brief. */
  better: text.nullable(),
};

/** The reviewer's first answer, given before the intent is shown. */
export const backTranslationSchema = z.strictObject({
  line: text,
  replies: z.array(text).readonly(),
});

export const reviewAnswerSchema = z.strictObject(reviewAnswer);

/** Thrown when an exported file cannot be accepted. Nothing of it is recorded. */
export class ExportRefusedError extends Error {
  readonly problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(`Nothing was recorded:\n${problems.map((problem) => `  - ${problem}`).join("\n")}`);
    this.name = "ExportRefusedError";
    this.problems = problems;
  }
}

export type DecisionExport = z.infer<typeof decisionExportSchema>;

export type NativeExport = z.infer<typeof nativeExportSchema>;

export type ChatCut = z.infer<typeof chatCutSchema>;

/** Reads the file the owner exported, or throws `ExportRefusedError`. */
export function parseDecisionExport(file: string): DecisionExport {
  return readExport(decisionExportSchema, file);
}

/** Reads the phrases and dishes the owner cut in a chat, or throws `ExportRefusedError`. */
export function parseChatCut(file: string): ChatCut {
  return readExport(chatCutSchema, file);
}

/** Reads the file the native speaker exported, or throws `ExportRefusedError`. */
export function parseNativeExport(file: string): NativeExport {
  return readExport(nativeExportSchema, file);
}

function readExport<Value>(schema: z.ZodType<Value>, file: string): Value {
  const result = schema.safeParse(readJson(file));
  if (result.success) return result.data;
  throw new ExportRefusedError(
    result.error.issues.map(({ path, message }) => `${path.map(String).join(".")}: ${message}`),
  );
}

function readJson(file: string): unknown {
  try {
    return JSON.parse(file);
  } catch {
    throw new ExportRefusedError(["This is not a file that a review page exports."]);
  }
}

export type BackTranslation = z.infer<typeof backTranslationSchema>;

export type Review = z.infer<typeof reviewSchema>;

export type NativeVerdict = z.infer<typeof nativeVerdictSchema>;

export type NativeList = z.infer<typeof nativeListSchema>;

export type Decision = z.infer<typeof decisionSchema>;

export type AiApproval = z.infer<typeof aiApprovalSchema>;

export type SpotCheckRecord = z.infer<typeof spotCheckRecordSchema>;

const reviewSchema = z.strictObject({
  textHash: hash,
  backTranslation: backTranslationSchema,
  ...reviewAnswer,
  date,
});

const mark = z.enum(nativeMarkKinds);

const nativeMarks = {
  id,
  textHash: hash,
  marks: z.strictObject({
    thai: mark,
    soundSpelling: z.enum(spellingMarkKinds),
    tip: mark,
  }) satisfies z.ZodType<Record<(typeof nativeParts)[number], string>>,
  /** The mark for the Word Meanings of the replies, and which ones were read. Null when none were. */
  replyMeanings: z.strictObject({ hash, mark }).nullable(),
  /** The recordings the native speaker heard to the end, each with a mark of its own. */
  clips: z.array(z.strictObject({ url: z.url(), mark })).readonly(),
  note: text.nullable(),
};

const nativeVerdictSchema = z.strictObject({
  ...nativeMarks,
  /** The main line that was read, so a "no" to it outlives another tip or reply. */
  spokenHash: hash,
  /** Words whose tones the native speaker confirmed although their letters say otherwise. */
  confirmedTones: z
    .array(z.strictObject({ word: text, tones: z.array(z.enum(tones)).readonly() }))
    .readonly(),
  reader: text,
  date,
});

const nativeListSchema = z.strictObject({
  seed: z.number().int(),
  /** Why each item must be read, by id. An item never leaves the list. */
  required: z.record(id, z.array(text).readonly()),
});

const ownerAnswer = {
  textHash: hash.nullable(),
  decision: z.enum(decisionKinds),
  note: text.nullable(),
};

/** Where the owner decided in a chat, with the question and the answer word for word. */
const chatSchema = z.strictObject({ thread: text, question: text, answer: text });

const decisionSchema = z
  .strictObject({
    ...ownerAnswer,
    /** Everything the owner read, one row each, to show beside a later change. Null when they read no text. */
    said: z.array(text).readonly().nullable(),
    date,
    /** Only when the owner decided in a chat, so that nobody takes it for a decision on the review page. */
    chat: chatSchema.exactOptional(),
  })
  .refine(
    ({ chat, decision, textHash, note, said }) =>
      chat === undefined ||
      (decision === "cut" && textHash === null && note === null && said === null),
    { message: "A chat can only cut a phrase, and says nothing about a text the owner read." },
  );

/** What the automated checks and the AI reviewers decided. It is never a decision of the owner. */
const aiApprovalSchema = z
  .strictObject({
    textHash: hash,
    verdict: z.enum(aiVerdicts),
    risk: z.enum(riskLevels),
    /** Every doubt, in words for the native speaker. */
    reasons: z.array(text).readonly(),
    scores: scoresSchema,
    /** Who and what looked at the text. */
    reviewers: z.array(text).min(1).readonly(),
    date,
  })
  .refine(({ verdict, risk }) => verdict === "hold" || risk !== "high", {
    message: "A high risk is held.",
  })
  .refine(({ verdict, reasons }) => verdict === "approve" || reasons.length > 0, {
    message: "A hold needs a reason.",
  });

/** What the review page exports when the owner has decided. */
const decisionExportSchema = z.strictObject({
  kind: z.literal("owner-decisions"),
  /** The fingerprint of the page the owner looked at. */
  page: hash,
  date,
  decisions: z
    .array(z.strictObject({ id, ...ownerAnswer }))
    .min(1)
    .refine(hasEachOnce, twice),
});

/** What somebody writes down when the owner cuts phrases or dishes in a chat. */
const chatCutSchema = z.strictObject({
  kind: z.literal("owner-chat"),
  date,
  ...chatSchema.shape,
  cut: z
    .array(id)
    .min(1)
    .refine((ids) => new Set(ids).size === ids.length, twice),
});

/** What the native speaker's page exports. */
const nativeExportSchema = z.strictObject({
  kind: z.literal("native-verdicts"),
  reader: text,
  date,
  verdicts: z.array(z.strictObject(nativeMarks)).min(1).refine(hasEachOnce, twice),
  /** What the page needs to go on from this file on another computer. The library never reads it. */
  work: z.unknown().optional(),
});

interface Identified {
  readonly id: string;
}

function hasEachOnce(answers: readonly Identified[]): boolean {
  return new Set(answers.map((answer) => answer.id)).size === answers.length;
}

const spotCheckRecordSchema = z.strictObject({
  /** The hash of the text and clips of every card the pack had, by id. */
  cards: z.record(id, hash),
  passed: z.boolean(),
  reviewer: text,
  date,
});

/** Every review of an item, oldest first, by id. */
export const reviewsSchema = z.record(id, z.array(reviewSchema).readonly());

/** Every native verdict, oldest first. */
export const nativeVerdictsSchema = z.array(nativeVerdictSchema);

/** The owner's latest decision on each item, by id. */
export const decisionsSchema = z.record(id, decisionSchema);

/** The latest AI approval of each item, by id. */
export const aiApprovalsSchema = z.record(id, aiApprovalSchema);

/** The latest spot-check of each pack, by pack id. */
export const spotChecksSchema = z.record(id, spotCheckRecordSchema);

export { nativeListSchema };
