import { Elysia, NotFound, ParseError, status, ValidationError } from "elysia";
import * as z from "zod";

/**
 * Caller-facing error codes: the closed wire contract every HTTP error answers with.
 */
export const apiErrorCodes = [
  "unauthorized",
  "not-found",
  "conflict",
  "validation",
  "bad-request",
  "internal",
] as const;

export type ApiErrorCode = (typeof apiErrorCodes)[number];

/**
 * HTTP status for each caller-facing error code.
 */
export const apiErrorStatus = {
  unauthorized: 401,
  "not-found": 404,
  conflict: 409,
  validation: 422,
  "bad-request": 400,
  internal: 500,
} as const satisfies Record<ApiErrorCode, number>;

export const apiIssueSchema = z.object({
  path: z.string(),
  message: z.string(),
});

/**
 * Body of every HTTP error: `{ error: { code, message, issues } }`, `issues` always an array.
 */
export const apiErrorBodySchema = z.object({
  error: z.object({
    code: z.enum(apiErrorCodes),
    message: z.string(),
    issues: z.array(apiIssueSchema),
  }),
});

export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>;

/**
 * The Learner sent no `Authorization: Bearer <token>` header.
 */
export class MissingAccessTokenError extends Error {
  override readonly name = "MissingAccessTokenError";

  constructor() {
    super("Sign in to continue: the request carries no bearer access token.");
  }
}

/**
 * The bearer access token is malformed, expired, or signed by an unknown key.
 */
export class InvalidAccessTokenError extends Error {
  override readonly name = "InvalidAccessTokenError";

  constructor(options?: ErrorOptions) {
    super("Sign in again: the access token is invalid or expired.", options);
  }
}

/**
 * No Phrase Card with this ID is saved in the Learner's Memory Bank.
 */
export class PhraseCardNotSavedError extends Error {
  override readonly name = "PhraseCardNotSavedError";

  readonly phraseCardId: string;

  constructor(phraseCardId: string) {
    super(`Phrase Card ${phraseCardId} is not in your Memory Bank.`);
    this.phraseCardId = phraseCardId;
  }
}

/**
 * The Phrase Card is already saved in the Learner's Memory Bank.
 */
export class PhraseCardAlreadySavedError extends Error {
  override readonly name = "PhraseCardAlreadySavedError";

  readonly phraseCardId: string;

  constructor(phraseCardId: string) {
    super(`Phrase Card ${phraseCardId} is already in your Memory Bank.`);
    this.phraseCardId = phraseCardId;
  }
}

/**
 * No Audio Clip exists with this ID.
 */
export class AudioClipNotFoundError extends Error {
  override readonly name = "AudioClipNotFoundError";

  readonly audioClipId: string;

  constructor(audioClipId: string) {
    super(`Audio Clip ${audioClipId} does not exist.`);
    this.audioClipId = audioClipId;
  }
}

/**
 * The one boundary translator: maps every domain and framework error to the wire contract,
 * masks anything unmapped as `internal`, and declares the 422 and 500 responses on every route.
 */
export const errorTranslator = new Elysia({ name: "@streetthai/api/error-translator" })
  .onError(MissingAccessTokenError, ({ error }) => apiError("unauthorized", error.message))
  .onError(InvalidAccessTokenError, ({ error }) => apiError("unauthorized", error.message))
  .onError(PhraseCardNotSavedError, ({ error }) => apiError("not-found", error.message))
  .onError(AudioClipNotFoundError, ({ error }) => apiError("not-found", error.message))
  .onError(PhraseCardAlreadySavedError, ({ error }) => apiError("conflict", error.message))
  .onError(NotFound, () => apiError("not-found", "No API route matches this path."))
  .onError(ParseError, () => apiError("bad-request", "The request body could not be parsed."))
  .onError(ValidationError, ({ error }) =>
    apiError(
      "validation",
      "The request does not match the route schema.",
      z.array(apiIssueSchema).catch([]).parse(error.all),
    ),
  )
  .onError(() => apiError("internal", "Something went wrong on our side. Try again later."))
  .guard({ schema: "merge", response: { 422: apiErrorBodySchema, 500: apiErrorBodySchema } })
  .as("global");

function apiError<const Code extends ApiErrorCode>(
  code: Code,
  message: string,
  issues: z.infer<typeof apiIssueSchema>[] = [],
) {
  return status(apiErrorStatus[code], { error: { code, message, issues } });
}
