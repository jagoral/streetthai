import { z } from "zod";
import { secondReaders, secondReadPoints } from "../data/second-readers.ts";
import { ExportRefusedError } from "./library-records.ts";

const text = z.string().trim().min(1);
const date = z.iso.date();
const reader = z.enum(["street", "gemini"]) satisfies z.ZodType<keyof typeof secondReaders>;
const marks = z.string().regex(new RegExp(`^[012]{${secondReadPoints.length}}$`));

const secondReadSchema = z.strictObject({
  textHash: z.string().regex(/^[0-9a-f]{64}$/),
  reader,
  /** The main line first, then the replies. */
  lines: z
    .array(
      z.strictObject({
        /** A digit from 0 to 2 for each of `secondReadPoints`. */
        marks,
        problem: text.nullable(),
      }),
    )
    .min(1)
    .readonly(),
  date,
});

/** What one second reader said about each line of one exact text. */
export type SecondRead = z.infer<typeof secondReadSchema>;

/** Every second reading of an item, oldest first, by id. */
export const secondReadsSchema = z.record(text, z.array(secondReadSchema).readonly());

const answerSchema = z.strictObject({
  reader,
  date,
  /** The marks of each line, by the code it was sent under. */
  marks: z.record(text, marks),
  problems: z.record(text, text),
});

export type SecondReadAnswer = z.infer<typeof answerSchema>;

/** Reads the answer of a second reader, or throws `ExportRefusedError`. */
export function parseSecondReadAnswer(file: string): SecondReadAnswer {
  const result = answerSchema.safeParse(JSON.parse(file));
  if (result.success) return result.data;
  throw new ExportRefusedError(
    result.error.issues.map(({ path, message }) => `${path.map(String).join(".")}: ${message}`),
  );
}
