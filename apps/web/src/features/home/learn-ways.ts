import type { ReactNode } from "react";

/** What Learn offers beside the steps of today, on every day and also once today is done. */
export interface LearnWays {
  /** The way to another Topic, at the top. */
  readonly chooseTopic: ReactNode;
  /** The exercises, under everything else. They never count as a step. */
  readonly practice: ReactNode;
}
