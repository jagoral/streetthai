import { dishTastes, type DishTaste } from "@streetthai/content";
import { cn } from "../../lib/utils.ts";
import { Chili } from "./taste-marks.tsx";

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
    <p
      data-slot="taste"
      className={cn("font-medium text-pretty first-letter:uppercase", className)}
    >
      Usually{" "}
      {wordsOf(taste).map((word, index) => (
        <span key={word}>
          {index > 0 && <span className="px-1 text-muted-foreground"> · </span>}
          {index === 0 && isHot && <Chili className="mr-1 size-[1.1em] -translate-y-[0.1em]" />}
          {word}
        </span>
      ))}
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

export function adviceFor(slug: string): readonly string[] {
  return dishTastes[slug]?.advice ?? [];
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
