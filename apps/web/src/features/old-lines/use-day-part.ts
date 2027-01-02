import { useHydrated } from "@tanstack/react-router";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { takenUpToday } from "./after-the-end.ts";
import type { MetDaysStore } from "../met-days/met-days.ts";
import { dayPart, type DayPart } from "./offer.ts";

/**
 * Where the Learner is in the program of today. Whoever has gone on to new phrases after its end learns again. The
 * server cannot know, so the first render says that they learn.
 */
export function useDayPart(metDays: MetDaysStore, memory: Pick<StageMemory, "takenUp">): DayPart {
  const isHydrated = useHydrated();
  if (!isHydrated || takenUpToday(memory, metDays) === "next") return "learn";
  return dayPart(metDays);
}
