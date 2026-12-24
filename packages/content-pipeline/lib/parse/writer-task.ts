import { z } from "zod";

/** What the pipeline remembers about an item it asked for, until an answer passes. */
export type WriterTask = z.infer<typeof writerTaskSchema>;

export function parseWriterTask(text: string): WriterTask {
  return writerTaskSchema.parse(JSON.parse(text));
}

const writerTaskSchema = z.strictObject({
  prompt: z.string(),
  /** Why an earlier text is written again, such as a native speaker's note. */
  reasons: z.array(z.string()).readonly(),
  rejected: z
    .array(z.strictObject({ answer: z.string(), problems: z.array(z.string()).readonly() }))
    .readonly(),
});
