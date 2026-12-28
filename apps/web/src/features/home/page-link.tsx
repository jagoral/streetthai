import type { PhraseCard } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { Chevron } from "../../components/chevron.tsx";
import { openerIn, useOpener, type FocusReturn } from "../../lib/focus-return.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";

export interface PageLinkProps {
  card: Pick<PhraseCard, "id" | "meaning" | "tip" | "replyVariants">;
  focusReturn: FocusReturn;
  /** Hears that the Learner leaves Home for the page. */
  onLeave: () => void;
}

/**
 * The way from the phrase on Home to its page. It is called after what stands there and not on Home: its Tip
 * and its replies. Without both there is no link.
 */
export function PageLink({ card, focusReturn, onLeave }: PageLinkProps) {
  const opener = useOpener(focusReturn, openerIn("home", "page"));
  const label = nameOf(card);
  if (label === undefined) return null;
  return (
    <Link
      ref={opener.ref}
      to="/phrases/$id"
      params={{ id: card.id }}
      state={{ fromLearn: true }}
      aria-label={`${label}: ${card.meaning}`}
      onClick={(event) => {
        if (isPlainClick(event)) onLeave();
        opener.onClick(event);
      }}
      className="group/way inline-flex h-9 shrink-0 items-center gap-1 rounded-full text-ui-md font-medium whitespace-nowrap text-muted-foreground underline-offset-4 transition-colors duration-120 ease-settle hover:text-foreground hover:underline"
    >
      {label}
      <Chevron direction="forward" className="size-4" />
    </Link>
  );
}

function nameOf({ tip, replyVariants }: PageLinkProps["card"]): string | undefined {
  if (replyVariants.length === 0) return tip === "" ? undefined : "Tip";
  return tip === "" ? "What they may say back" : "What they may say back, and a tip";
}
