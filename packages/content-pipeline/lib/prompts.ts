import type { DishBrief, PhraseBrief, PriceBrief } from "./briefs.ts";

export function phrasePrompt(brief: PhraseBrief): string {
  return [
    `Situation: ${brief.situation}`,
    `The learner wants to: ${brief.intent}`,
    `Sentence type: ${brief.sentence === "question" ? "direct question" : "statement or polite request"}`,
  ].join("\n");
}

export function pricePrompt(brief: PriceBrief): string {
  return `Situation: ${brief.situation}\nAmount: ${brief.amount} baht\nReading: ${brief.reading}`;
}

export function dishPrompt(brief: DishBrief): string {
  return `Dish: ${brief.name}, ${brief.description}`;
}
