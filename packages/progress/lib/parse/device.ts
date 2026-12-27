import { z } from "zod";
import type { DeviceAnswer, DeviceRecord } from "../device.ts";
import { progressAnswerSchema, readEntries } from "./entries.ts";

const answerSchema = progressAnswerSchema.extend({ entries: z.array(z.unknown()) });

const recordSchema = z.object({
  name: z.string().min(1),
  number: z.int().min(0),
  version: z.int().min(0).nullable(),
  entries: z.array(z.unknown()),
  waiting: z.array(z.string()),
});

/** Reads what the server answered, or `undefined` when it is no answer. */
export function parseProgressAnswer(body: string): DeviceAnswer | undefined {
  try {
    const { version, refused, isFull, entries, others } = answerSchema.parse(JSON.parse(body));
    const read = readEntries(entries);
    const readByServer = new Set([...read.entries.keys(), ...read.others.keys()]);
    return { version, refused, isFull, readByServer, ...readEntries([...entries, ...others]) };
  } catch {
    return undefined;
  }
}

/** Reads the record of an area, or `undefined` when there is none that can be read. */
export function parseDeviceRecord(kept: string | null): DeviceRecord | undefined {
  if (kept === null) return undefined;
  try {
    const { entries, ...record } = recordSchema.parse(JSON.parse(kept));
    return { ...record, ...readEntries(entries) };
  } catch {
    return undefined;
  }
}

/** The text that `parseDeviceRecord` reads, also in a version of the app that can read more of it. */
export function writeDeviceRecord({ entries, others, ...record }: DeviceRecord): string {
  return JSON.stringify({ ...record, entries: [...entries.values(), ...others.values()] });
}
