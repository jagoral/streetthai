import { indexOf } from "./make-index.ts";
import type { PackLibrary } from "./packs.ts";
import type { StudioPack } from "./schema.ts";

/** Wraps already parsed packs as a library with its index, for tests and tools. */
export function libraryFrom(packs: readonly StudioPack[]): PackLibrary {
  return {
    index: indexOf(packs),
    entries: packs.map((pack) => ({ id: pack.id, load: async () => pack })),
    async loadOrderLines() {
      const { orderLinesOf } = await import("./order-lines.ts");
      return orderLinesOf(packs);
    },
    async loadTopicLines() {
      const { topicLinesOf } = await import("./topic-lines.ts");
      return topicLinesOf(packs);
    },
    async loadVerbLines() {
      const { verbLinesOf } = await import("./verb-lines.ts");
      return verbLinesOf(packs);
    },
    async loadLists() {
      const { listsOf } = await import("./library-lists.ts");
      return listsOf(packs);
    },
    async loadTalkLines() {
      const { talkLinesOf } = await import("./talk-lines-file.ts");
      return talkLinesOf(packs);
    },
    async loadReplies() {
      const { replyMeaningsOf } = await import("./reply-meanings.ts");
      return replyMeaningsOf(packs);
    },
  };
}
