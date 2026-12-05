import { Elysia, status } from "elysia";
import * as z from "zod";
import type { authMacro } from "./auth.ts";
import {
  apiErrorBodySchema,
  PhraseCardAlreadySavedError,
  PhraseCardNotSavedError,
} from "./errors.ts";

export const savedPhraseCardSchema = z.object({
  id: z.string(),
  phraseCardId: z.string(),
  savedAt: z.iso.datetime(),
});

export type SavedPhraseCard = z.infer<typeof savedPhraseCardSchema>;

export type MemoryBankRoutesOptions = {
  auth: ReturnType<typeof authMacro>;
  now: () => Date;
  generateId: () => string;
};

/**
 * Memory Bank routes: the Learner saves, lists, reads and removes Phrase Cards.
 */
export function memoryBankRoutes({ auth, now, generateId }: MemoryBankRoutesOptions) {
  const memoryBanks = new Map<string, Map<string, SavedPhraseCard>>();
  const memoryBankOf = (learnerId: string) => {
    const existing = memoryBanks.get(learnerId);
    if (existing !== undefined) return existing;
    const created = new Map<string, SavedPhraseCard>();
    memoryBanks.set(learnerId, created);
    return created;
  };

  return new Elysia({ prefix: "/memory-bank/phrase-cards" })
    .use(auth)
    .get(
      "/",
      {
        auth: true,
        query: z.object({ limit: z.coerce.number().int().min(1).max(100).default(20) }),
        response: { 200: z.object({ items: z.array(savedPhraseCardSchema) }) },
      },
      ({ learner, query }) => ({
        items: [...memoryBankOf(learner.learnerId).values()].slice(0, query.limit),
      }),
    )
    .post(
      "/",
      {
        auth: true,
        body: z.object({ phraseCardId: z.string().min(1) }),
        response: { 201: savedPhraseCardSchema, 409: apiErrorBodySchema },
      },
      ({ learner, body }) => {
        const memoryBank = memoryBankOf(learner.learnerId);
        if (memoryBank.has(body.phraseCardId)) {
          throw new PhraseCardAlreadySavedError(body.phraseCardId);
        }
        const saved = {
          id: generateId(),
          phraseCardId: body.phraseCardId,
          savedAt: now().toISOString(),
        };
        memoryBank.set(body.phraseCardId, saved);
        return status(201, saved);
      },
    )
    .get(
      "/:phraseCardId",
      {
        auth: true,
        params: z.object({ phraseCardId: z.string().min(1) }),
        response: { 200: savedPhraseCardSchema, 404: apiErrorBodySchema },
      },
      ({ learner, params }) => {
        const saved = memoryBankOf(learner.learnerId).get(params.phraseCardId);
        if (saved === undefined) throw new PhraseCardNotSavedError(params.phraseCardId);
        return saved;
      },
    )
    .delete(
      "/:phraseCardId",
      {
        auth: true,
        params: z.object({ phraseCardId: z.string().min(1) }),
        response: { 200: z.object({ removed: z.string() }), 404: apiErrorBodySchema },
      },
      ({ learner, params }) => {
        if (!memoryBankOf(learner.learnerId).delete(params.phraseCardId)) {
          throw new PhraseCardNotSavedError(params.phraseCardId);
        }
        return { removed: params.phraseCardId };
      },
    );
}
