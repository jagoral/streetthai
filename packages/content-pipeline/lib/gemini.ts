import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText, NoObjectGeneratedError, Output } from "ai";
import { z } from "zod";
import { dishInstructions, phraseInstructions, priceInstructions } from "./data/instructions.ts";
import type { WriteBatch, WriteRequest } from "./batch.ts";
import { generatedSchemas, splitBatch, type ItemKind } from "./parse/generated.ts";
import type { Generation } from "./adapters.ts";

export interface GeminiOptions {
  readonly apiKey: string;
  readonly fetch: typeof globalThis.fetch;
}

/**
 * Writes batches of items with Gemini Helium (ADR-0009). Sends the briefs and the writing rules,
 * nothing else. Token use is split evenly over the batch.
 */
export function createGeminiWriter(options: GeminiOptions): WriteBatch {
  const model = createGoogleGenerativeAI(options)("gemini-helium");
  return async (kind, requests) => {
    const { text, inputTokens, outputTokens } = await generate(kind, batchPrompt(requests));
    return splitBatch(text, requests.length).map((item) => ({
      text: item,
      inputTokens: Math.ceil(inputTokens / requests.length),
      outputTokens: Math.ceil(outputTokens / requests.length),
    }));
  };

  async function generate(kind: ItemKind, prompt: string): Promise<Generation> {
    try {
      const { text, usage } = await generateText({
        model,
        output: Output.object({ schema: z.object({ items: z.array(generatedSchemas[kind]) }) }),
        providerOptions: { google: { thinkingConfig: { thinkingLevel: "minimal" } } },
        instructions: instructions[kind],
        prompt,
      });
      return { text, ...tokens(usage) };
    } catch (error) {
      if (!NoObjectGeneratedError.isInstance(error)) throw error;
      return { text: error.text ?? "", ...tokens(error.usage) };
    }
  }
}

/** The user message for a batch: every brief, numbered, with what was wrong with its last version. */
export function batchPrompt(requests: readonly WriteRequest[]): string {
  const briefs = requests.map(({ prompt, problems }, index) =>
    [
      `ITEM ${index + 1}`,
      prompt,
      ...(problems.length === 0
        ? []
        : ["An earlier version was thrown away. Write a new one without these problems:"]),
      ...problems.map((problem) => `- ${problem}`),
    ].join("\n"),
  );
  return [`Write ${requests.length} items, one per brief, in this order.`, ...briefs].join("\n\n");
}

interface Usage {
  readonly inputTokens?: number | undefined;
  readonly outputTokens?: number | undefined;
}

function tokens(usage: Usage | undefined) {
  return { inputTokens: usage?.inputTokens ?? 0, outputTokens: usage?.outputTokens ?? 0 };
}

const instructions = {
  phrase: phraseInstructions,
  price: priceInstructions,
  dish: dishInstructions,
} as const satisfies Readonly<Record<ItemKind, string>>;
