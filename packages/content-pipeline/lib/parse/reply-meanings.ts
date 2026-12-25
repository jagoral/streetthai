import { z } from "zod";

const text = z.string().trim().min(1);

const meaning = text
  .refine((words) => !/[\p{Script=Thai}_*]/u.test(words), "Write plain English, with spaces.")
  .refine((words) => words.split(" ").length <= mostWords, "Write at most four words.");

const mostWords = 4;

/** The checked Word Meanings of one reply. */
const checkedMeaningsSchema = z.strictObject({
  /** What the man's voice says, for whoever reads the file. The hash decides where it belongs. */
  thai: text,
  wordMeanings: z.array(meaning).min(1).readonly(),
  date: z.iso.date(),
});

export type ReplyMeanings = z.infer<typeof replyMeaningsSchema>;

/** The checked Word Meanings of replies, by the hash of the reply they belong to. */
export const replyMeaningsSchema = z.record(
  z.string().regex(/^[0-9a-f]{64}$/),
  checkedMeaningsSchema,
);

/** What the writer answers: the Word Meanings of each reply, by its code. */
export const writtenMeaningsSchema = z.record(text, z.array(meaning));

/** What the checker answers for each reply, by its code: "ok", or what is wrong. */
export const checkedAnswerSchema = z.record(text, text);
