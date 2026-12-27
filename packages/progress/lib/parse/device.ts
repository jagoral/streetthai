import * as z from "zod/mini";
import type { DeviceAnswer, DeviceRecord } from "../device.ts";
import { progressAnswerSchema, readEntries } from "./entries.ts";

const answerSchema = z.extend(progressAnswerSchema, { entries: z.array(z.unknown()) });

const recordSchema = z.object({
  name: z.string().check(z.minLength(1)),
  number: z.int().check(z.gte(0)),
  version: z.nullable(z.int().check(z.gte(0))),
  entries: z.array(z.unknown()),
  waiting: z.array(z.string()),
  shown: z.array(z.string()),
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
