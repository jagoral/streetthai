import { z } from "zod";

/** Thrown when ffmpeg's `loudnorm` filter printed no usable measurement, for example on silence. */
export class LoudnessReportError extends Error {
  constructor() {
    super("ffmpeg printed no finite loudness measurement for the clip.");
    this.name = "LoudnessReportError";
  }
}

/** Reads the integrated loudness, in LUFS, from the JSON block that `loudnorm=print_format=json` prints at the end of ffmpeg's log. */
export function parseLoudness(log: string): number {
  const block = /\{[^{}]*\}/u.exec(log.slice(Math.max(0, log.lastIndexOf("{"))))?.[0];
  if (block === undefined) throw new LoudnessReportError();
  const result = loudnessSchema.safeParse(JSON.parse(block));
  if (!result.success) throw new LoudnessReportError();
  return result.data.input_i;
}

const loudnessSchema = z.object({ input_i: z.string().transform(Number).pipe(z.number()) });
