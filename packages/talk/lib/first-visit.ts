import type { LineId } from "./lines.ts";
import { withFact, type TalkRecord } from "./record.ts";
import { openOf } from "./story.ts";
import type { TalkWorld } from "./world.ts";

export interface FirstVisitHeld {
  readonly world: Pick<TalkWorld, "scripts" | "day">;
  /** Whom they talked to, as the first choice of Evening 1 names them. */
  readonly who: "ploy";
  /** The lines that were new to the Learner, in their order. They return on the same day, as new lines do. */
  readonly learned: readonly LineId[];
  /** Everything else that was heard or said there. */
  readonly met: readonly LineId[];
}

/**
 * The record after the first visit. That is Evening 1 with screens of its own, and the Evenings after it go on as if
 * `startEvening` had told it. The results of the lines are written outside. Doing it twice changes nothing.
 */
export function afterFirstVisit(
  record: TalkRecord,
  { world: { scripts, day }, who, learned, met }: FirstVisitHeld,
): TalkRecord {
  const { street } = record;
  const evening = 1;
  if (street.open?.evening === evening) return record;
  const opens = scripts.evenings.find((one) => one.evening === evening)?.opens;
  if (opens === undefined || opens === "nothing") return record;
  const held: TalkRecord = {
    ...record,
    visit: null,
    street: {
      ...street,
      answers: { ...street.answers, [firstTalkChoice]: { id: who, times: 1 } },
      open: openOf(opens, evening),
      lastDay: day,
      lastLine: learned.at(-1) ?? street.lastLine,
      doneOn: day,
      visits: street.visits + 1,
      met: [...new Set([...street.met, ...met, ...learned])],
      today: { day, lines: learned.map((line) => ({ line, returns: 0 })) },
    },
  };
  return withFact(held, { kind: "evening", evening }, day);
}

const firstTalkChoice = "first-talk";
