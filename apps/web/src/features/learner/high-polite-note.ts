import type { PhraseCard } from "@streetthai/content";
import { useRouteContext } from "@tanstack/react-router";
import { useEffect, useSyncExternalStore } from "react";
import type { SettingStorage } from "../../audio/click-sounds-setting.ts";
import { highPoliteReason, whyHighPoliteWord } from "../../lib/high-polite-word.ts";
import { keysOf } from "../conversation/conversation-places.ts";
import type { ConversationStore } from "../conversation/conversation-store.ts";
import { useLearner } from "./use-learner-voice.ts";

/**
 * Whether a phrase still has to say why it ends in ká. It says so once, at the first such phrase, and never to
 * somebody who has read it in the first conversation. Injected from the composition root (`router.tsx`) through
 * the router context key `highPoliteNote`.
 */
export interface HighPoliteNote {
  /** The same object until something changes. */
  read(): HighPoliteState;
  /** Notes that the phrase `id` says it, so that no other phrase does. */
  tell(id: string): void;
  subscribe(onChange: () => void): () => void;
}

export interface HighPoliteState {
  readonly isTold: boolean;
  /** The phrase that said it since the app opened. It goes on saying it, so that nothing moves under the reader. */
  readonly toldBy: string | undefined;
}

export const highPoliteNoteKey = "streetthai.high-polite-word.v1";

/** When the browser blocks the storage, it lasts until the app reloads. */
export function createHighPoliteNote(openStorage: () => SettingStorage): HighPoliteNote {
  const listeners = new Set<() => void>();
  let state: HighPoliteState | undefined;

  function isKept(): boolean {
    try {
      return openStorage().getItem(highPoliteNoteKey) !== null;
    } catch {
      return false;
    }
  }

  const read = () => (state ??= { isTold: isKept(), toldBy: undefined });

  return {
    read,
    tell(id) {
      if (read().isTold) return;
      state = { isTold: true, toldBy: id };
      try {
        openStorage().setItem(highPoliteNoteKey, "told");
      } catch {}
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

type Card = Pick<PhraseCard, "id" | "lines">;

/**
 * Why a phrase ends in ká, for the first one that somebody who says kâ meets. `open` is the phrase on the
 * screen, once the page shows its words. The server and the first render in the browser say nothing.
 */
export function useHighPoliteNote(
  open: Card | undefined,
): (card: Card | undefined) => string | undefined {
  const {
    highPoliteNote: note = nobody,
    conversationStore,
    db,
  } = useRouteContext({ strict: false });
  const { isTold, toldBy } = useSyncExternalStore(note.subscribe, note.read, () => told);
  const { voice } = useLearner(db);
  const textOf = (card: Card | undefined) => {
    if (card === undefined || voice !== "female") return undefined;
    if (isTold ? toldBy !== card.id : hasReadInTalk(conversationStore)) return undefined;
    const reason = highPoliteReason(card.lines[voice]);
    return reason && whyHighPoliteWord(voice, reason);
  };
  const tells = textOf(open) === undefined ? undefined : open?.id;
  useEffect(() => {
    if (tells !== undefined) note.tell(tells);
  }, [note, tells]);
  return textOf;
}

/** Whether the Learner has come to "What's your name?" in the first conversation, which says it there. */
function hasReadInTalk(store: ConversationStore | undefined): boolean {
  if (store === undefined) return false;
  const place = store.readPlace();
  if (place === undefined) return store.hasSaidLines();
  if (place.part !== "learn") return true;
  const keys = keysOf("learn", { occupation: undefined });
  return store.hasSaidLines() || keys.indexOf(place.key) >= keys.indexOf("ask-name");
}

const told: HighPoliteState = { isTold: true, toldBy: undefined };
const nobody: HighPoliteNote = { read: () => told, tell() {}, subscribe: () => () => {} };
