import { dishTastes, type DishTaste } from "@streetthai/content";
import { cn } from "../../lib/utils.ts";
import { DottedWords } from "./dotted-words.tsx";
import { Chili } from "./taste-marks.tsx";
import type { DishOrder } from "./use-dish-order.ts";

interface DishTasteProps {
  readonly slug: string;
  readonly className?: string;
}

/** What the usual plate of a dish is like, in one line, with what is hot beside it. */
export function TasteLine({ slug, className }: DishTasteProps) {
  const taste = dishTastes[slug];
  if (taste === undefined) return null;
  const isHot = taste.heat === "spicy" || taste.heat === "a-little";
  return (
    <p data-slot="taste" className={cn("font-medium text-pretty", className)}>
      <DottedWords
        words={wordsOf(taste)}
        start={<>Usually {isHot && <Chili className="mr-1 size-[1.1em] -translate-y-[0.1em]" />}</>}
      />
    </p>
  );
}

interface TasteAdviceProps {
  readonly sentences: readonly string[];
  readonly className?: string;
}

/** What a Learner can do about the taste, in whole sentences. */
export function TasteAdvice({ sentences, className }: TasteAdviceProps) {
  return sentences.length === 0 ? null : (
    <p className={cn("text-pretty", className)}>{sentences.join(" ")}</p>
  );
}

/** What to know about the taste of a dish, and before the choice of its meat. */
export function adviceOf(slug: string, { advice }: Pick<DishOrder, "advice">): readonly string[] {
  return [...(dishTastes[slug]?.advice ?? []), ...advice];
}

/**
 * That a dish is usually not spicy, in a whole sentence with what can taste hot with it all the same. Nothing for a
 * dish whose line does not say so.
 */
export function mildSentence(slug: string): string | undefined {
  const taste = dishTastes[slug];
  if (taste?.words[0] !== "not spicy") return undefined;
  const { hotBeside, isPeppery = false } = taste;
  const beside = hotBeside === undefined ? "" : butHot[hotBeside];
  const pepper = beside === "" ? ", but often peppery" : ", and the dish is often peppery";
  return `This dish is usually not spicy${beside}${isPeppery ? pepper : ""}.`;
}

/** The words in the order of a sentence: what can taste hot with a mild dish stands last, right after "not spicy". */
function wordsOf({ words, hotBeside, isPeppery }: DishTaste): readonly string[] {
  const [first, ...others] = words;
  if (hotBeside !== undefined)
    return [...others, first + butHot[hotBeside], ...(isPeppery ? ["often peppery"] : [])];
  return isPeppery ? [...others, `${first}, but often peppery`] : words;
}

const butHot = {
  sauce: ", but the sauce is",
  chilies: ", but the chilies beside it are",
  "chili-powder": ", but the chili powder beside it is",
} as const;
