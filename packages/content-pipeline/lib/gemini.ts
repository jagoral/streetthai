import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText, NoObjectGeneratedError, Output } from "ai";
import { dishInstructions, phraseInstructions, priceInstructions } from "./data/instructions.ts";
import { generatedSchemas, type ItemKind } from "./parse/generated.ts";
import type { WriteItem } from "./pipeline.ts";

export interface GeminiOptions {
  readonly apiKey: string;
  readonly fetch: typeof globalThis.fetch;
}

/** Writes items with Gemini Helium (ADR-0009). Sends the brief and the writing rules, nothing else. */
export function createGeminiWriter(options: GeminiOptions): WriteItem {
  const model = createGoogleGenerativeAI(options)("gemini-helium");
  return async (kind, prompt, problems) => {
    try {
      const { text, usage } = await generateText({
        model,
        output: Output.object({ schema: generatedSchemas[kind] }),
        instructions: instructions[kind],
        prompt: withProblems(prompt, problems),
      });
      return { text, ...tokens(usage) };
    } catch (error) {
      if (!NoObjectGeneratedError.isInstance(error)) throw error;
      return { text: error.text ?? "", ...tokens(error.usage) };
    }
  };
}

interface Usage {
  readonly inputTokens?: number | undefined;
  readonly outputTokens?: number | undefined;
}

function tokens(usage: Usage | undefined) {
  return { inputTokens: usage?.inputTokens ?? 0, outputTokens: usage?.outputTokens ?? 0 };
}

function withProblems(prompt: string, problems: readonly string[]): string {
  if (problems.length === 0) return prompt;
  return [
    prompt,
    "",
    "An earlier version was thrown away for these reasons. Write a new one without them:",
    ...problems.map((problem) => `- ${problem}`),
  ].join("\n");
}

const instructions = {
  phrase: phraseInstructions,
  price: priceInstructions,
  dish: dishInstructions,
} as const satisfies Readonly<Record<ItemKind, string>>;
