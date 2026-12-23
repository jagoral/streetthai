import type { DishBrief, PhraseBrief, PriceBrief } from "./briefs.ts";

export function phrasePrompt(brief: PhraseBrief): string {
  return [
    `Situation: ${brief.situation}`,
    `The learner wants to: ${brief.intent}`,
    `Sentence type: ${brief.sentence === "question" ? "direct question" : "statement or polite request"}`,
  ].join("\n");
}

/** Asks for the usual card, so its replies fit a learner line the owner already approved. */
export function repliesPrompt(brief: PhraseBrief, learnerThai: string): string {
  return `${phrasePrompt(brief)}\nThe male learner line is already written: ${learnerThai}. Keep it as it is.`;
}

export function pricePrompt(brief: PriceBrief): string {
  return `Situation: ${brief.situation}\nAmount: ${brief.amount} baht\nReading: ${brief.reading}`;
}

export function dishPrompt(brief: DishBrief): string {
  return `Dish: ${brief.name}, ${brief.description}`;
}
