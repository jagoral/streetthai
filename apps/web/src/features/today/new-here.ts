import type { TodayShown } from "./today-state.ts";

export const firstQuestion = "Somebody on your street would like to say hello.";

/** *Today* of somebody quite new. It needs nothing that the phone knows, so the server sends it whole. */
export const newHere: TodayShown = {
  is: "new",
  onWall: false,
  question: firstQuestion,
  large: { words: "Start", minutes: 3, how: "evening", goesTo: "first visit" },
  small: [],
};
