import type { PhraseCard } from "@streetthai/content";
import { cn } from "../../lib/utils.ts";
import { notForSafety } from "../food/dish-words.ts";

export interface AllergyLineProps {
  phrase: Pick<PhraseCard, "id" | "meaning">;
  className?: string;
}

/**
 * What the app says beside a phrase about food that the Learner does not eat, because the phrase and its
 * answers tell nobody about an allergy. It is text of the app and never a part of the card. Any other phrase
 * has no such line.
 */
export function AllergyLine({ phrase: { id, meaning }, className }: AllergyLineProps) {
  if (!aboutFoodNotEaten.has(id)) return null;
  return (
    <p data-slot="allergy-line" className={cn("text-pretty", className)}>
      <span className="font-medium">Allergy:</span> “{meaning.replace(/\.$/, "")}” does not tell the
      cook about an allergy. {notForSafety}
    </p>
  );
}

export const aboutFoodNotEaten: ReadonlySet<string> = new Set([
  "dont-eat-meat",
  "dont-eat-pork",
  "dont-eat-beef",
  "vegetarian",
  "eat-jee",
]);
