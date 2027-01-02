import { answerLists, type AnswerList, type LineId } from "./lines.ts";
import type { Claim, Scripts } from "./script.ts";
import type { NamedLine } from "./script-lines.ts";
import type { Planned, PlannedLine } from "./visit.ts";
import type { TalkWorld } from "./world.ts";

/** What a visit has said about the Learner and the weather, each by what it is about. */
export type Claims = ReadonlyMap<string, ReadonlySet<string>>;

export const noClaims: Claims = new Map();

/** What this line says about them. A dish or a day that answers with a picture is an answer like no other. */
export function claimsOf({ scripts, library }: ClaimsWorld, line: LineId): readonly Claim[] {
  const written = scripts.claims[line];
  if (written !== undefined) return written;
  return answerLists
    .filter((list) =>
      library
        .answersIn(list)
        .some((one) => one.line === line || one.kinds?.some((kind) => kind.line === line)),
    )
    .map((list): Claim => `${aboutOf[list]}: ${line}`);
}

/** With what these lines say. What other people say counts only where it is no mistake about the Learner. */
export function withClaims(world: ClaimsWorld, before: Claims, lines: readonly LineId[]): Claims {
  const claims = new Map(before);
  for (const claim of lines.flatMap((line) => claimsOf(world, line))) {
    const { about, says } = partsOf(claim);
    claims.set(about, new Set([...(claims.get(about) ?? []), says]));
  }
  return claims;
}

/** Whether one of these lines says something else than the visit does. */
export function contradicts(world: ClaimsWorld, said: Claims, lines: readonly LineId[]): boolean {
  return lines
    .flatMap((line) => claimsOf(world, line))
    .map(partsOf)
    .some(({ about, says }) => [...(said.get(about) ?? [])].some((one) => one !== says));
}

/** What holds on other days too. Yesterday the Learner could be hungry, and tonight they are full. */
export function lasting(said: Claims): Claims {
  return new Map([...said].filter(([about]) => lastingThings.has(about)));
}

export function lastingLines(world: ClaimsWorld, lines: readonly LineId[]): readonly LineId[] {
  return lines.filter((line) =>
    claimsOf(world, line).every((claim) => lastingThings.has(partsOf(claim).about)),
  );
}

/** The lines of a story that say something about the Learner: their own, the questions to them, and the weather. */
export function toldLines(
  { claims }: Pick<Scripts, "claims">,
  lines: readonly NamedLine[],
): readonly LineId[] {
  return lines
    .filter(({ by, line }) => by === "learner" || (claims[line] ?? []).some(isOfEverybody))
    .map(({ line }) => line);
}

/** What an exchange says about the Learner and the weather, without what somebody in it has wrong. */
export function linesOfExchange(
  { scripts, library }: ClaimsWorld,
  turns: readonly Planned[],
): readonly LineId[] {
  const isWrong = turns.some((turn) => turn.is === "line" && believes(turn));
  return turns.flatMap((turn) => {
    if (turn.is === "line") return [turn.use.line];
    if (turn.is !== "voice" || isWrong) return [];
    const isAboutThem =
      !library.isQuestion(turn.line) && !(scripts.claims[turn.line] ?? []).some(isOfEverybody);
    return isAboutThem ? [] : [turn.line];
  });
}

type ClaimsWorld = Pick<TalkWorld, "scripts" | "library">;

function believes({ use }: PlannedLine): boolean {
  return use.use === "check" && use.belief !== null;
}

function isOfEverybody(claim: Claim): boolean {
  return claim.startsWith("weather: ") || claim.endsWith(": asked");
}

interface ClaimParts {
  readonly about: string;
  readonly says: string;
}

function partsOf(claim: Claim): ClaimParts {
  const at = claim.indexOf(": ");
  return { about: claim.slice(0, at), says: claim.slice(at + 2) };
}

const lastingThings: ReadonlySet<string> = new Set(["spice", "partner", "stay"]);

const aboutOf = { dishes: "dish", days: "day" } as const satisfies Record<AnswerList, string>;
