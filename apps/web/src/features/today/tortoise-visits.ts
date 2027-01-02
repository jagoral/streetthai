/**
 * The Evenings after which the tortoise sets off to see what Golf hides behind his door. It comes only where the story
 * leaves a riddle that somebody could go and look at, and it never tells what it has seen.
 */
export const tortoiseVisits: readonly TortoiseVisit[] = [
  {
    afterEvening: 4,
    setsOff: "The tortoise is on its way to look. Don’t wait up.",
    isBack: "The tortoise has seen it. It isn’t saying.",
  },
];

export interface TortoiseVisit {
  readonly afterEvening: number;
  /** Under the riddle, on the evening on which it sets off. */
  readonly setsOff: string;
  /** Under the same riddle, when the next Evening comes. */
  readonly isBack: string;
}

export function tortoiseVisit(nextEvening: number): TortoiseVisit | undefined {
  return tortoiseVisits.find(({ afterEvening }) => afterEvening === nextEvening - 1);
}
