import * as z from "zod/mini";
import type { StudioPack } from "./schema.ts";

/** By the id of the phrase, in the order of its card: the second one of `eaten-yet` is the line `eaten-yet#2`. */
export type ReplyMeanings = Readonly<Record<string, readonly string[]>>;

/** Reads what `loadReplies` of a library gives. */
export function readReplyMeanings(stored: unknown): ReplyMeanings {
  return replyMeaningsSchema.parse(stored);
}

/** What `src/content/replies.json` holds. */
export function replyMeaningsOf(packs: readonly StudioPack[]): ReplyMeanings {
  return Object.fromEntries(
    packs.flatMap(({ phrases }) =>
      phrases
        .filter(({ replyVariants }) => replyVariants.length > 0)
        .map(({ id, replyVariants }) => [id, replyVariants.map(({ meaning }) => meaning)]),
    ),
  );
}

const replyMeaningsSchema = z.record(z.string(), z.array(z.string()));
