import { z } from "zod";
import {
  contentPackSchema,
  type ContentPack,
  type Dish,
  type PhraseCard,
  type PriceItem,
  type ReviewStatus,
} from "./schema.ts";
import { committedPacks } from "./packs.ts";

export const buildModes = ["internal", "user-testing", "live"] as const;

export type BuildMode = (typeof buildModes)[number];

export type ThinSliceContent = {
  readonly phrases: readonly PhraseCard[];
  readonly prices: readonly PriceItem[];
  readonly dishes: readonly Dish[];
};

export class ContentPackError extends Error {
  readonly problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(`A content pack is invalid:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    this.name = "ContentPackError";
    this.problems = problems;
  }
}

/**
 * Validates one content pack and throws a ContentPackError that names every
 * broken field.
 */
export function parseContentPack(input: unknown): ContentPack {
  const result = contentPackSchema.safeParse(input);
  if (!result.success) {
    throw new ContentPackError(result.error.issues.map(describeIssue));
  }
  return result.data;
}

/**
 * Loads the thin-slice content a build may show (ADR-0009). `internal` loads
 * every pack and status, `placeholder` included, for internal UI work and
 * tests. `user-testing` loads `generated` and `audited` items from packs that
 * passed the automated checks. `live` loads them only from packs whose native
 * spot-check passed.
 */
export function loadContent(
  mode: BuildMode,
  packs: readonly unknown[] = committedPacks,
): ThinSliceContent {
  const admitted = packs.map(parseContentPack).filter((pack) => admitsPack(mode, pack));
  const visible = <T extends { readonly status: ReviewStatus }>(item: T): boolean =>
    admitsStatus(mode, item.status);
  return {
    phrases: admitted.flatMap((pack) => pack.phrases).filter(visible),
    prices: admitted.flatMap((pack) => pack.prices).filter(visible),
    dishes: admitted.flatMap((pack) => pack.dishes).filter(visible),
  };
}

function admitsPack(mode: BuildMode, pack: ContentPack): boolean {
  switch (mode) {
    case "internal":
      return true;
    case "user-testing":
      return pack.automatedChecksPassed;
    case "live":
      return pack.automatedChecksPassed && pack.spotCheck?.passed === true;
  }
}

function admitsStatus(mode: BuildMode, status: ReviewStatus): boolean {
  return mode === "internal" || status !== "placeholder";
}

function describeIssue(issue: z.core.$ZodIssue): string {
  const path = issue.path.map(String).join(".");
  return path === "" ? issue.message : `${path}: ${issue.message}`;
}
