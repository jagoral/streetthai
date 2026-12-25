import { z } from "zod";
import { secondReaders, secondReadPoints } from "../data/second-readers.ts";
import { ExportRefusedError } from "./library-records.ts";

const text = z.string().trim().min(1);
const date = z.iso.date();
const reader = z.enum(["street", "gemini"]) satisfies z.ZodType<keyof typeof secondReaders>;
const marks = z.string().regex(new RegExp(`^[012]{${secondReadPoints.length}}$`));

const readLineSchema = z
  .strictObject({
    /** What the reader wrote before it saw more: its own line in Thai, or what ours says in English. */
    first: text,
    /** A digit from 0 to 2 for each of `secondReadPoints`. */
    marks,
    problem: text.nullable(),
  })
  .refine((line) => lostPoints(line.marks) > 0 === (line.problem !== null), {
    message: "A line needs a problem exactly when it loses a point.",
  });

const secondReadSchema = z.strictObject({
  textHash: z.string().regex(/^[0-9a-f]{64}$/),
  reader,
  /** The main line first, then the replies. */
  lines: z.array(readLineSchema).min(1).readonly(),
  date,
});

/** What one second reader said about each line of one exact text. */
export type SecondRead = z.infer<typeof secondReadSchema>;

/** Every second reading of an item, oldest first, by id. */
export const secondReadsSchema = z.record(
  text,
  z.array(secondReadSchema).refine(hasOneAnswerEach, "A reader read one text twice.").readonly(),
);

function hasOneAnswerEach(reads: readonly SecondRead[]): boolean {
  return new Set(reads.map((read) => `${read.reader} ${read.textHash}`)).size === reads.length;
}

const answerSchema = z.strictObject({
  reader,
  date,
  /** The marks of each line, by the code it was sent under. */
  marks: z.record(text, marks),
  firsts: z.record(text, text),
  problems: z.record(text, text),
});

export type SecondReadAnswer = z.infer<typeof answerSchema>;

/** How many points a line lost of the two for each digit. */
export function lostPoints(digits: string): number {
  return [...digits].reduce((lost, mark) => lost + 2 - Number(mark), 0);
}

/** The readings as they are stored, or `ExportRefusedError` for one that breaks a rule. */
export function checkedSecondReads(
  reads: Readonly<Record<string, readonly SecondRead[]>>,
): z.infer<typeof secondReadsSchema> {
  return accepted(secondReadsSchema.safeParse(reads));
}

/** Reads the answer of a second reader, or throws `ExportRefusedError`. */
export function parseSecondReadAnswer(file: string): SecondReadAnswer {
  return accepted(answerSchema.safeParse(JSON.parse(file)));
}

function accepted<Value>(result: z.ZodSafeParseResult<Value>): Value {
  if (result.success) return result.data;
  throw new ExportRefusedError(
    result.error.issues.map(({ path, message }) => `${path.map(String).join(".")}: ${message}`),
  );
}
