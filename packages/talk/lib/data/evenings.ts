import type { EveningScript } from "../script.ts";
import { firstWeek } from "./first-week.ts";
import { secondWeek } from "./second-week.ts";

export const evenings: readonly EveningScript[] = [...firstWeek, ...secondWeek];
