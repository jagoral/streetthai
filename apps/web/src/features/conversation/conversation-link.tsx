import { Link, useHydrated, useRouteContext } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { createFocusReturn, useOpener } from "../../lib/focus-return.ts";
import { hasSpoken, linesAddress } from "./conversation-address.ts";

/** What every way back to the first conversation is called. */
export const conversationTitle = "Your first conversation";

export interface ConversationLinkProps {
  /** Names the link, so that it takes the focus back when the conversation closes. */
  name: string;
  className: string;
  children: ReactNode;
}

/**
 * A way back to the first conversation. It opens the page with the Learner's lines, or the first line when
 * they have none yet. It shows nothing while a clip of the conversation is missing.
 */
export function ConversationLink({ name, className, children }: ConversationLinkProps) {
  const { content, conversationStore, focusReturn = noReturn } = useRouteContext({ strict: false });
  const opener = useOpener(focusReturn, name);
  const isHydrated = useHydrated();
  if (content?.hasFirstConversation !== true) return null;
  const hasLines =
    isHydrated && conversationStore !== undefined && hasSpoken(conversationStore.read());
  return (
    <Link
      to="/hello"
      {...(hasLines && { hash: linesAddress })}
      hashScrollIntoView={false}
      ref={opener.ref}
      onClick={(event) => {
        conversationStore?.noteWayIn("row");
        opener.onClick(event);
      }}
      className={className}
    >
      {children}
    </Link>
  );
}

const noReturn = createFocusReturn();
