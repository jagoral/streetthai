import type { StageMemory } from "../../stage/stage-memory.ts";
import type { LocalDay, MetDaysStore } from "../met-days/met-days.ts";

/** What a Learner can take up once the day is done: the other old phrases, or the next new ones. */
export type AfterTheEnd = "more" | "next";

/** What was taken up on a desktop, and on which day. The way back to Learn leads there again. */
export interface TakenUp {
  readonly on: LocalDay;
  readonly what: AfterTheEnd;
}

/** What the Learner has taken up today on this desktop, until they end it or the app reloads. */
export function takenUpToday(
  { takenUp }: Pick<StageMemory, "takenUp">,
  metDays: Pick<MetDaysStore, "today">,
): AfterTheEnd | undefined {
  return takenUp?.on === metDays.today() ? takenUp.what : undefined;
}
