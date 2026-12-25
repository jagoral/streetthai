import type { Voice } from "@streetthai/content";
import { parseAlignment, parseTranscript } from "./parse/elevenlabs-responses.ts";
import type { Align, Speak, Transcribe } from "./adapters.ts";
import {
  delivery,
  listeningPrice,
  speechPrice,
  type CreditMeter,
  type Price,
} from "./credit-meter.ts";
import { clipSeconds } from "./mastering.ts";

/** Bua (female) and Kirin (male), native Thai voices the owner chose (ADR-0009). */
export const voiceIds = {
  female: "wNftMm9mfNi0FgrxUWTC",
  male: "uI1epevl1X6hqrxEciKt",
} as const satisfies Readonly<Record<Voice, string>>;

export interface ElevenLabsOptions {
  readonly apiKey: string;
  readonly fetch: typeof globalThis.fetch;
  /** Every call is paid through it, so recording stops at the owner's limit. */
  readonly meter: CreditMeter;
}

/** Thrown when ElevenLabs refuses a request. */
export class ElevenLabsError extends Error {
  readonly status: number;

  constructor(path: string, status: number, body: string) {
    super(`ElevenLabs answered ${status} on ${path}: ${body.slice(0, 300)}`);
    this.name = "ElevenLabsError";
    this.status = status;
  }
}

export function createElevenLabsSpeaker(options: ElevenLabsOptions): Speak {
  return async (thai, voice, seed) => {
    const response = await send(
      options,
      `/v1/text-to-speech/${voiceIds[voice]}?output_format=mp3_44100_128`,
      {
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          text: `${delivery} ${thai}`,
          model_id: "eleven_v4",
          language_code: "th",
          seed,
        }),
      },
      speechPrice(thai),
    );
    return { mp3: new Uint8Array(await response.arrayBuffer()), credits: creditsFrom(response) };
  };
}

export function createElevenLabsTranscriber(options: ElevenLabsOptions): Transcribe {
  return async (mp3) => {
    const body = new FormData();
    body.set("model_id", "scribe_v3");
    body.set("language_code", "tha");
    body.set("tag_audio_events", "false");
    body.set("numbers_format", "words");
    body.set("file", audioFile(mp3), "clip.mp3");
    const response = await send(
      options,
      "/v1/speech-to-text",
      { body },
      listeningPrice(clipSeconds(mp3)),
    );
    return parseTranscript(await response.json());
  };
}

export function createElevenLabsAligner(options: ElevenLabsOptions): Align {
  return async (thai, mp3) => {
    const body = new FormData();
    body.set("text", thai);
    body.set("file", audioFile(mp3), "clip.mp3");
    const response = await send(
      options,
      "/v1/forced-alignment",
      { body },
      listeningPrice(clipSeconds(mp3)),
    );
    return parseAlignment(await response.json());
  };
}

function audioFile(mp3: Uint8Array): Blob {
  return new Blob([new Uint8Array(mp3)], { type: "audio/mpeg" });
}

async function send(
  options: ElevenLabsOptions,
  path: string,
  init: Pick<RequestInit, "body" | "headers">,
  price: Price,
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("xi-api-key", options.apiKey);
  const response = await options.meter.pay(path, price, async () => {
    const answer = await options.fetch(`https://api.elevenlabs.io${path}`, {
      ...init,
      method: "POST",
      headers,
    });
    const isRefused = refusals.has(answer.status);
    if (!answer.ok && !isRefused) {
      throw new ElevenLabsError(path, answer.status, await answer.text());
    }
    return { value: answer, credits: isRefused ? 0 : creditsFrom(answer) };
  });
  if (!response.ok) throw new ElevenLabsError(path, response.status, await response.text());
  return response;
}

/** Answers that say the request was not carried out, so it costs nothing. */
const refusals: ReadonlySet<number> = new Set([400, 401, 402, 403, 404, 422, 429]);

/** What the vendor says a call cost. Anything but a whole number above zero says nothing. */
function creditsFrom(response: Response): number | null {
  const cost = response.headers.get("character-cost") ?? "";
  return /^[1-9]\d*$/.test(cost) ? Number(cost) : null;
}
