import { z } from "zod";
import { heldEntrySchema, nameOf, progressAnswerSchema, type ProgressAnswer } from "./entries.ts";
import type { DeviceRecord } from "../device.ts";

const looseAnswerSchema = progressAnswerSchema.extend({ entries: z.array(z.unknown()) });

const recordSchema = z.object({
  name: z.string().min(1),
  number: z.int().min(0),
  version: z.int().min(0).nullable(),
  entries: z.array(z.unknown()),
  waiting: z.array(z.string()),
});

/**
 * Reads what the server answered, or `undefined` when it is no answer. An entry from a newer server that this
 * version of the app does not know is left out alone.
 */
export function parseProgressAnswer(body: string): ProgressAnswer | undefined {
  try {
    const answer = looseAnswerSchema.parse(JSON.parse(body));
    return { ...answer, entries: readable(answer.entries) };
  } catch {
    return undefined;
  }
}

/** Reads the record of an area, or `undefined` when there is none that can be read. */
export function parseDeviceRecord(kept: string | null): DeviceRecord | undefined {
  if (kept === null) return undefined;
  try {
    const { entries, waiting, ...record } = recordSchema.parse(JSON.parse(kept));
    const known = new Map(readable(entries).map((entry) => [nameOf(entry), entry]));
    return { ...record, entries: known, waiting: waiting.filter((name) => known.has(name)) };
  } catch {
    return undefined;
  }
}

/** The text that `parseDeviceRecord` reads. */
export function writeDeviceRecord(record: DeviceRecord): string {
  return JSON.stringify({ ...record, entries: [...record.entries.values()] });
}

function readable(entries: readonly unknown[]) {
  return entries.flatMap((entry) => heldEntrySchema.safeParse(entry).data ?? []);
}
