import { asTitle } from "../../lib/as-title.ts";
import { cn } from "../../lib/utils.ts";
import { EndLine, NextUp } from "../steps/end-line.tsx";
import { howToSayIt, type SentencePart } from "./how-to-say-it.ts";

export interface SentenceEndsProps {
  /** The Build-up, by the name in its address. */
  buildUp: string;
  /** The English of the phrase that Next opens, or `undefined` when every phrase of the Topic is done. */
  following: string | undefined;
  /** Whether there is room for the name of what follows. */
  hasRoom?: boolean;
  className?: string;
}

/**
 * Says on the last step of a Build-up that the sentence is complete, or how Thai asks, where the Build-up shows
 * that, and which phrase follows.
 */
export function SentenceEnds({
  buildUp,
  following,
  hasRoom = true,
  className = "",
}: SentenceEndsProps) {
  const next = following === undefined ? undefined : `“${asTitle(following)}”`;
  const parts = howToSayIt[buildUp];
  if (parts !== undefined) {
    return (
      <p
        data-slot="end-line"
        className={cn(
          "text-ui-md text-balance brief:text-ui-sm lg:max-[89.99rem]:text-ui-sm",
          className,
        )}
      >
        {parts.map((part, index) => (
          <Part key={index} part={part} />
        ))}
        {hasRoom && next === undefined && " This Topic is finished."}
        {hasRoom && next !== undefined && (
          <NextUp className="block compact:hidden lg:max-[89.99rem]:hidden">{next}</NextUp>
        )}
      </p>
    );
  }
  return (
    <EndLine next={hasRoom ? next : undefined} className={className}>
      {hasRoom && next === undefined
        ? "The sentence is complete. This Topic is finished."
        : "The sentence is complete."}
    </EndLine>
  );
}

interface PartProps {
  part: SentencePart;
}

function Part({ part }: PartProps) {
  if (typeof part === "string") return part;
  return <span className="font-sound font-semibold whitespace-nowrap">{part.sound}</span>;
}
