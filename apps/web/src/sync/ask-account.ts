import { isSessionUnknown } from "../billing/session-unknown.ts";
import { parseProgressAnswer, type DeviceAnswer, type ProgressRequest } from "@streetthai/progress";

/** What came back from the account. */
export type Reply =
  | { readonly kind: "answer"; readonly answer: DeviceAnswer }
  /** The server does not know the session any more. */
  | { readonly kind: "ended" }
  /** The server cannot read the request, so the same one again would not help. */
  | { readonly kind: "refused" }
  /** The server is there and has a fault, something on the way refused the request, or it was silent for too long. */
  | { readonly kind: "failed" }
  /** The request did not get out. */
  | { readonly kind: "offline" };

/** Sends one request for the account behind this token. It never rejects. */
export type AskAccount = (token: string, request: ProgressRequest) => Promise<Reply>;

export interface AskAccountOptions {
  readonly fetch: (input: string, init: RequestInit) => Promise<Response>;
  readonly sleep: (ms: number) => Promise<void>;
}

/** So long the server may be silent. */
export const longestWait = 15_000;

export function createAskAccount({ fetch, sleep }: AskAccountOptions): AskAccount {
  return async (token, request) => {
    const body = JSON.stringify(request);
    const giveUp = new AbortController();
    const reply = send(body, token, giveUp.signal);
    const silence = sleep(longestWait).then((): Reply => {
      giveUp.abort();
      return { kind: "failed" };
    });
    return Promise.race([reply, silence]);
  };

  async function send(body: string, token: string, signal: AbortSignal): Promise<Reply> {
    let response: Response;
    try {
      response = await fetch("/api/v1/learner/progress", {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body,
        signal,
        keepalive: body.length < longestKeptAlive,
      });
    } catch {
      return { kind: "offline" };
    }
    if (await isSessionUnknown(response)) return { kind: "ended" };
    if (unreadable.has(response.status)) return { kind: "refused" };
    if (!response.ok) return { kind: "failed" };
    try {
      const answer = parseProgressAnswer(await response.text());
      return answer === undefined ? { kind: "failed" } : { kind: "answer", answer };
    } catch {
      return { kind: "failed" };
    }
  }
}

/** Every other refusal, such as one by a proxy on the way, may be over a moment later. */
const unreadable: ReadonlySet<number> = new Set([400, 413, 422]);

/** A browser lets requests of up to 64 KB in all go on after the page has gone. Three bytes per character are possible. */
const longestKeptAlive = 20_000;
