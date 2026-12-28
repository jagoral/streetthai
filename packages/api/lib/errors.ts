import { NotFound, ParseError, ValidationError } from "elysia";
import { z } from "zod";

/**
 * Caller-facing error codes: the closed wire contract every HTTP error answers with.
 */
export const apiErrorCodes = [
  "unauthorized",
  "session-ended",
  "not-found",
  "conflict",
  "validation",
  "bad-request",
  "payment-service",
  "internal",
] as const;

export type ApiErrorCode = (typeof apiErrorCodes)[number];

/**
 * HTTP status for each caller-facing error code.
 */
export const apiErrorStatus = {
  unauthorized: 401,
  "session-ended": 401,
  "not-found": 404,
  conflict: 409,
  validation: 422,
  "bad-request": 400,
  "payment-service": 502,
  internal: 500,
} as const satisfies Record<ApiErrorCode, number>;

export const apiIssueSchema = z.object({
  path: z.string(),
  message: z.string(),
});

export type ApiIssue = z.infer<typeof apiIssueSchema>;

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
 * The refusal of a request that brought a session which this server does not know. A device hides the progress of the
 * account after it, so a request without a session, or one that lost it on the way, never gets this answer.
 */
export function sessionEnded(): ApiError {
  return new ApiError("session-ended", "This session has ended. Sign in to continue.");
}

/**
 * Optional `issues` for the response body and a `cause` kept server-side only.
 */
export interface ApiErrorOptions {
  issues?: readonly ApiIssue[];
  cause?: unknown;
}

/**
 * An error already in the wire contract. Route code throws it to answer with `code`; the boundary
 * sends its `code`, `message` and `issues`, and never its `cause`.
 */
export class ApiError extends Error {
  override readonly name = "ApiError";
  readonly code: ApiErrorCode;
  readonly issues: readonly ApiIssue[];

  constructor(code: ApiErrorCode, message: string, options: ApiErrorOptions = {}) {
    super(message, options.cause === undefined ? {} : { cause: options.cause });
    this.code = code;
    this.issues = options.issues ?? [];
  }

  get status(): (typeof apiErrorStatus)[ApiErrorCode] {
    return apiErrorStatus[this.code];
  }

  toBody(): ApiErrorBody {
    return { error: { code: this.code, message: this.message, issues: [...this.issues] } };
  }
}

/**
 * Maps any thrown value to an `ApiError`. Framework refusals carry no `cause`, since theirs can
 * echo request input; everything unmapped is masked as `internal`, keeping the original as `cause`.
 */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof NotFound) {
    return new ApiError("not-found", "No API route matches this path.");
  }
  if (error instanceof ParseError) {
    return new ApiError("bad-request", "The request body could not be parsed.");
  }
  if (error instanceof ValidationError) {
    return new ApiError("validation", "The request does not match the route schema.", {
      issues: z.array(apiIssueSchema).catch([]).parse(error.all),
    });
  }
  return new ApiError("internal", "Something went wrong on our side. Try again later.", {
    cause: error,
  });
}
