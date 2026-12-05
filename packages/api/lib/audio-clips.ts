import { Elysia } from "elysia";
import * as z from "zod";
import { apiErrorBodySchema, AudioClipNotFoundError } from "./errors.ts";

/**
 * Audio Clip routes: serve a recorded Audio Clip as binary `audio/wav`.
 */
export function audioClipRoutes() {
  return new Elysia({ prefix: "/audio-clips" }).get(
    "/:audioClipId",
    {
      params: z.object({ audioClipId: z.string().min(1) }),
      response: { 404: apiErrorBodySchema },
      detail: {
        responses: {
          200: {
            description: "The Audio Clip as WAV audio",
            content: { "audio/wav": { schema: { type: "string", format: "binary" } } },
          },
        },
      },
    },
    ({ params }) => {
      if (params.audioClipId !== silentClipId) {
        throw new AudioClipNotFoundError(params.audioClipId);
      }
      return new Blob([silentWav()], { type: "audio/wav" });
    },
  );
}

const silentClipId = "silence";

function silentWav(): Uint8Array<ArrayBuffer> {
  const header = new DataView(new ArrayBuffer(44));
  const ascii = (offset: number, text: string) => {
    for (const [index, char] of [...text].entries()) {
      header.setUint8(offset + index, char.charCodeAt(0));
    }
  };
  ascii(0, "RIFF");
  header.setUint32(4, 36, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, 1, true);
  header.setUint32(24, 16_000, true);
  header.setUint32(28, 32_000, true);
  header.setUint16(32, 2, true);
  header.setUint16(34, 16, true);
  ascii(36, "data");
  header.setUint32(40, 0, true);
  return new Uint8Array(header.buffer);
}
