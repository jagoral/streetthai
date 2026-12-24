import type { DishBrief, PhraseBrief, PriceBrief, WordBrief } from "./parse/manifest.ts";

export function phrasePrompt(brief: PhraseBrief): string {
  return [
    ...spokenPrompt(brief),
    `Replies: ${brief.replies}`,
    ...(brief.cue === undefined ? [] : [`It is a reaction, said when: ${brief.cue}`]),
  ].join("\n");
}

export function wordPrompt(brief: WordBrief): string {
  return spokenPrompt(brief).join("\n");
}

function spokenPrompt(brief: WordBrief): readonly string[] {
  return [
    `Situation: ${brief.situation}`,
    `The learner wants to: ${brief.intent}`,
    `Sentence type: ${brief.sentence === "question" ? "direct question" : "statement or polite request"}`,
    ...(brief.notes ?? []),
  ];
}

export function pricePrompt(brief: PriceBrief): string {
  return `Situation: ${brief.situation}\nAmount: ${brief.amount} baht\nReading: ${brief.reading}`;
}

export function dishPrompt(brief: DishBrief): string {
  return `Dish: ${brief.name}, ${brief.description}`;
}
