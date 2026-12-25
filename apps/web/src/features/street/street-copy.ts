import type { StreetBall, StreetView } from "./street-story.ts";
import type { StreetLineId, StreetTalk } from "./street-talk.ts";

export const streetTitle = "The street in the dark";

/** What the ball does, said under it. */
export const ballWords: Readonly<Record<StreetBall, string>> = {
  start: "Touch the ball",
  again: "Hear Lek again",
  on: "Go on",
  thank: "Thank Lek",
  begin: "Begin",
  say: "Say it aloud, then touch the ball",
  restart: "Once more in the dark",
};

/** Why an answer did not fit. */
export const missedWords: Partial<Record<StreetLineId, string>> = {
  bill: "But you have not eaten yet.",
  delicious: "But there is no food yet.",
};

export interface StreetHeading {
  /** Small above the title: what the title answers. */
  readonly before?: string;
  readonly title: string;
  readonly text?: string;
}

/** The words over the lane at a stage that needs some. A line is in English only once it was heard. */
export function headingOf(
  { stage, answered, answers, line }: StreetView,
  talk: StreetTalk,
): StreetHeading | undefined {
  const asked = answered === undefined ? undefined : talk[answered].meaning;
  switch (stage) {
    case "dark":
      return { title: "It is dark in the lane.", text: "Turn on the sound." };
    case "choose":
      if (asked === undefined) return undefined;
      return {
        title: asked,
        text:
          answers.length === 1
            ? "Tap the other answer."
            : line === undefined
              ? "Tap the answer that fits."
              : "Listen to both answers.",
      };
    case "dark-again":
      return {
        title: "The lane is dark again.",
        text: "Lek speaks first. This time, say your lines yourself.",
      };
    case "your-turn":
      if (line === undefined) return undefined;
      return { ...(asked !== undefined && { before: asked }), title: talk[line].meaning };
    case "theft":
      return { title: "The cat was hungry, too." };
    default:
      return undefined;
  }
}
