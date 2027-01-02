import type * as z from "zod/mini";
import { studioPackSchema, type StudioPack } from "../schema.ts";

export class StudioPackError extends Error {
  readonly problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(`A Studio Pack is invalid:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    this.name = "StudioPackError";
    this.problems = problems;
  }
}

/**
 * Validates one raw Studio Pack and throws a StudioPackError that names every broken field. It reads the same object
 * only once, because the server makes a catalog for each request, so nobody may change an object that they gave.
 */
export function parseStudioPack(input: unknown): StudioPack {
  if (typeof input !== "object" || input === null) return validated(input);
  const before = read.get(input);
  if (before !== undefined) return before;
  const pack = validated(input);
  read.set(input, pack);
  return pack;
}

const read = new WeakMap<object, StudioPack>();

function validated(input: unknown): StudioPack {
  const result = studioPackSchema.safeParse(input);
  if (!result.success) {
    throw new StudioPackError(result.error.issues.map(describeIssue));
  }
  return result.data;
}

function describeIssue(issue: z.core.$ZodIssue): string {
  const path = issue.path.map(String).join(".");
  return path === "" ? issue.message : `${path}: ${issue.message}`;
}
