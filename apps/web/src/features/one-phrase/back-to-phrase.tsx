import type { TopicPhrase } from "@streetthai/content";
import { Chevron } from "../../components/chevron.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { cn } from "../../lib/utils.ts";
import { LineRowParts, lineRowClassName } from "../phrases/line-row.tsx";

export interface BackToPhraseProps {
  card: TopicPhrase;
  /** Hears a press, and when it was. */
  onBack: (at: number) => void;
}

/** The row over a large answer, which makes the line of the Learner large again and plays it. */
export function BackToPhrase({ card: { meaning }, onBack }: BackToPhraseProps) {
  return (
    <button
      type="button"
      data-slot="own-row"
      data-practice=""
      onClick={({ timeStamp }) => onBack(timeStamp)}
      className={cn(lineRowClassName, "mt-1 lg:w-fit lg:hover:bg-muted")}
    >
      <LineRowParts
        lead={<Chevron direction="back" className="size-4.5 text-foreground" />}
        label="Back to"
        sentence={asTitle(meaning)}
      />
    </button>
  );
}
