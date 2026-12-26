import * as z from "zod/mini";

const buildUpSearchSchema = z.object({ from: z.catch(z.optional(z.literal("phrase")), undefined) });

/** The part of the address of a Build-up that keeps whether its phrase opened it. Back then leads there. */
export interface BuildUpSearch {
  from?: "phrase";
}

export function readBuildUpSearch(search: unknown): BuildUpSearch {
  const read = buildUpSearchSchema.safeParse(search);
  return read.success && read.data.from !== undefined ? { from: read.data.from } : {};
}
