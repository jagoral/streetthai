import { streamText, type LanguageModel } from "ai";
import { Elysia } from "elysia";
import * as z from "zod";

export type CaptureRoutesOptions = {
  languageModel: LanguageModel;
};

/**
 * Capture routes: stream a decode of the captured text, token by token, from the language model.
 */
export function captureRoutes({ languageModel }: CaptureRoutesOptions) {
  return new Elysia({ prefix: "/capture" }).post(
    "/decode/stream",
    { body: z.object({ text: z.string().min(1).max(500) }) },
    async function* ({ body }) {
      const result = streamText({ model: languageModel, prompt: body.text });
      for await (const delta of result.textStream) yield delta;
    },
  );
}
