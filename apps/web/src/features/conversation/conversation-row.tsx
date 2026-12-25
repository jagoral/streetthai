import { Chevron } from "../../components/chevron.tsx";
import { ConversationLink, conversationTitle } from "./conversation-link.tsx";

export interface ConversationRowProps {
  /** Names the row, so that it takes the focus back. */
  name: string;
}

/** The row at the top of the Topic "Introducing yourself" that opens the first conversation. */
export function ConversationRow({ name }: ConversationRowProps) {
  return (
    <ConversationLink
      name={name}
      className="-mx-4 mt-6 flex min-h-16 items-center gap-3.5 rounded-3xl bg-card px-4 py-2.5 text-card-foreground transition-colors duration-120 ease-settle touch-control hover:bg-muted active:bg-muted lg:max-w-120"
    >
      <span className="min-w-0 flex-1 text-ui-lead font-medium wrap-anywhere">
        {conversationTitle}
      </span>
      <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
    </ConversationLink>
  );
}
