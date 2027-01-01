import type { Voice } from "@streetthai/content";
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

/** Who says a line: a person of a talk, or else the Learner. */
export function speakerOf(brief: Pick<WordBrief, "speaker">): string {
  return brief.speaker ?? "The learner";
}

function spokenPrompt(brief: WordBrief): readonly string[] {
  return [
    `Situation: ${brief.situation}`,
    `${speakerOf(brief)} wants to: ${brief.intent}`,
    `Sentence type: ${brief.sentence === "question" ? "direct question" : "statement or polite request"}`,
    ...(brief.voice === undefined ? [] : [onlyVoiceNotes[brief.voice]]),
    ...(brief.notes ?? []),
  ];
}

export function pricePrompt(brief: PriceBrief): string {
  return `Situation: ${brief.situation}\nAmount: ${brief.amount} baht\nReading: ${brief.reading}`;
}

export function dishPrompt(brief: DishBrief): string {
  return `Dish: ${brief.name}, ${brief.description}`;
}

const onlyVoiceNotes: Readonly<Record<Voice, string>> = {
  male: 'Only a man says this line, so write it as he says it, and leave out "female".',
  female: 'Only a woman says this line, so write it as she says it, and leave out "female".',
};
