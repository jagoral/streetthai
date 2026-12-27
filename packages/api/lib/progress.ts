import type { WideEventFields } from "@streetthai/logging";
import { parseProgressRequest, type ProgressAnswer } from "@streetthai/progress";
import { ApiError } from "./errors.ts";
import type { ProgressStore } from "./progress-store.ts";

/** So large may the body of one exchange be. */
export const maxProgressBytes = 64 * 1024;

/** Dependencies passed to `handleProgress` from `createApi`. */
export interface ProgressHandlerContext {
  request: Request;
  learnerId: string;
  now: () => Date;
  progress: ProgressStore;
  wideEvent: { set: (fields: WideEventFields) => void };
}

/**
 * Handles `POST /api/v1/learner/progress`: joins what a device of the signed-in Learner sends with what the
 * account holds. The wide event holds counts, never what somebody learns.
 */
export async function handleProgress({
  request,
  learnerId,
  now,
  progress,
  wideEvent,
}: ProgressHandlerContext): Promise<ProgressAnswer> {
  wideEvent.set({ op: "learner.progress" });
  if (Number(request.headers.get("content-length")) > maxProgressBytes) throw tooLarge();
  const body = await request.text();
  if (new TextEncoder().encode(body).length > maxProgressBytes) throw tooLarge();

  const sent = parseProgressRequest(body);
  if (sent === undefined) {
    throw new ApiError("bad-request", "The request body is not an exchange of progress.");
  }
  const answer = await progress.exchange(learnerId, sent, now());
  if (answer === undefined) throw new ApiError("unauthorized", "Sign in to continue.");

  wideEvent.set({
    sentCount: sent.entries.length + sent.unreadable,
    refusedCount: answer.refused,
    answeredCount: answer.entries.length,
    progressVersion: answer.version,
    isProgressFull: answer.isFull,
  });
  return answer;
}

function tooLarge(): ApiError {
  return new ApiError("bad-request", "The request body is too large. Send fewer entries.");
}
