import type { LanguageModelV4, LanguageModelV4StreamPart } from "@ai-sdk/provider";
import { MockLanguageModelV4 } from "ai/test";

export type ScriptedLanguageModelOptions = {
  /** Text deltas the model streams, in order. */
  chunks: readonly string[];
  /** Waits between two consecutive text deltas, such as a 300 ms timer or an instant fake. */
  waitBetweenChunks: () => Promise<void>;
};

/**
 * A fake AI SDK language model that streams scripted text deltas, for tests and for
 * deployments that must not call a real provider.
 */
export function createScriptedLanguageModel({
  chunks,
  waitBetweenChunks,
}: ScriptedLanguageModelOptions): LanguageModelV4 {
  return new MockLanguageModelV4({
    provider: "streetthai-scripted",
    modelId: "scripted",
    doStream: async () => ({
      stream: new ReadableStream<LanguageModelV4StreamPart>({
        async start(controller) {
          controller.enqueue({ type: "stream-start", warnings: [] });
          controller.enqueue({ type: "text-start", id: "text-0" });
          for (const [index, delta] of chunks.entries()) {
            if (index > 0) await waitBetweenChunks();
            controller.enqueue({ type: "text-delta", id: "text-0", delta });
          }
          controller.enqueue({ type: "text-end", id: "text-0" });
          controller.enqueue({
            type: "finish",
            finishReason: { unified: "stop", raw: undefined },
            usage: {
              inputTokens: { total: 0, noCache: 0, cacheRead: 0, cacheWrite: 0 },
              outputTokens: { total: chunks.length, text: chunks.length, reasoning: 0 },
            },
          });
          controller.close();
        },
      }),
    }),
  });
}
