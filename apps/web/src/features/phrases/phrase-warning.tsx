import type { PhraseCard } from "@streetthai/content";
import { warningOf } from "./phrase-warnings.ts";

export interface PhraseWarningProps {
  phrase: Pick<PhraseCard, "id">;
}

/** When a phrase may be said, under its title in a list, for the few that say so on their own page too. */
export function PhraseWarning({ phrase }: PhraseWarningProps) {
  const warning = warningOf(phrase);
  if (warning === undefined) return null;
  return (
    <span data-slot="phrase-warning" className="block text-ui-sm">
      {warning}
    </span>
  );
}
