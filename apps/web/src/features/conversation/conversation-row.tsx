import {
  conversationOccupations,
  moreConversationOccupations,
  type Voice,
} from "@streetthai/content";
import { useHydrated, useRouteContext } from "@tanstack/react-router";
import { useId } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { asTitle } from "../../lib/as-title.ts";
import type { RowCard } from "../phrases/phrase-row.tsx";
import { hasSpoken } from "./conversation-address.ts";
import { ConversationLink, conversationTitle } from "./conversation-link.tsx";

export interface ConversationRowProps {
  /** Names the row, so that it takes the focus back. */
  name: string;
  /** The card of a phrase of the Topic, or of a job behind "Another job", once it is loaded. */
  cardOf: (id: string) => RowCard | undefined;
  voice: Voice;
}

/**
 * The row at the top of the Topic "Getting to know people" that opens the first conversation. Under its
 * title stands what the Learner said about their work, so that they meet that line again before the talk.
 */
export function ConversationRow({ name, cardOf, voice }: ConversationRowProps) {
  const titleId = useId();
  const workId = useId();
  const work = useChosenWork();
  const card = work === undefined ? undefined : cardOf(work);
  return (
    <ConversationLink
      name={name}
      {...(card !== undefined && { labelledBy: titleId, describedBy: workId })}
      className={rowClassName}
    >
      <span className="min-w-0 flex-1 wrap-anywhere">
        <span id={titleId} className="block text-ui-lead font-medium">
          {conversationTitle}
        </span>
        {card !== undefined && (
          <span id={workId} className="block">
            <span className="block pt-1 text-ui-sm text-muted-foreground">
              {asTitle(card.meaning)}
            </span>
            <span className="block pt-0.5">
              <ToneSyllables syllables={card.lines[voice].syllables} size="list" />
            </span>
          </span>
        )}
      </span>
      <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
    </ConversationLink>
  );
}

export type ConversationAgainRowProps = Pick<ConversationRowProps, "name">;

/**
 * The same way in the Topic with "Hello!", where a Learner looks for the talk with Bee. It is there once they
 * have had it.
 */
export function ConversationAgainRow({ name }: ConversationAgainRowProps) {
  const { conversationStore } = useRouteContext({ strict: false });
  const isHydrated = useHydrated();
  if (!isHydrated || conversationStore === undefined) return null;
  if (!conversationStore.hasSaidLines() && !hasSpoken(conversationStore.read())) return null;
  return (
    <ConversationLink name={name} className={rowClassName}>
      <span className="min-w-0 flex-1 wrap-anywhere">
        <span className="block text-ui-lead font-medium">{conversationTitle}</span>{" "}
        <span className="block text-ui-sm text-muted-foreground">
          Talk with Bee, your neighbour, again
        </span>
      </span>
      <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
    </ConversationLink>
  );
}

const rowClassName =
  "-mx-4 mt-6 flex min-h-16 items-center gap-3.5 rounded-3xl bg-card px-4 py-2.5 text-card-foreground transition-colors duration-120 ease-settle touch-control hover:bg-muted active:bg-muted lg:max-w-120";

/** The line that the Learner chose for their work, or `undefined` when they skipped it or chose none. */
function useChosenWork(): string | undefined {
  const { conversationStore } = useRouteContext({ strict: false });
  const isHydrated = useHydrated();
  if (!isHydrated || conversationStore === undefined) return undefined;
  const { occupation } = conversationStore.read();
  return [...conversationOccupations, ...moreConversationOccupations].find(
    (id) => id === occupation,
  );
}
