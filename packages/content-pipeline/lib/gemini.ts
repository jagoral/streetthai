import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText, NoObjectGeneratedError, Output } from "ai";
import { phraseInstructions } from "./data/phrase-instructions.ts";
import { generatedPhraseSchema } from "./parse/generated-phrase.ts";
import type { WritePhrase } from "./pipeline.ts";

export interface GeminiOptions {
  readonly apiKey: string;
  readonly fetch: typeof globalThis.fetch;
}

/** Writes phrases with Gemini Helium (ADR-0009). Sends the brief and the writing rules, nothing else. */
export function createGeminiWriter(options: GeminiOptions): WritePhrase {
  const model = createGoogleGenerativeAI(options)("gemini-helium");
  return async (brief, problems) => {
    try {
      const { text, usage } = await generateText({
        model,
        output: Output.object({ schema: generatedPhraseSchema }),
        instructions: phraseInstructions,
        prompt: promptFor(brief, problems),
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

function promptFor(brief: Parameters<WritePhrase>[0], problems: readonly string[]): string {
  const lines = [
    `Situation: ${brief.situation}`,
    `The learner wants to: ${brief.intent}`,
    `Sentence type: ${brief.sentence === "question" ? "direct question" : "statement or polite request"}`,
  ];
  if (problems.length > 0) {
    lines.push(
      "",
      "An earlier version was thrown away for these reasons. Write a new one without them:",
      ...problems.map((problem) => `- ${problem}`),
    );
  }
  return lines.join("\n");
}
