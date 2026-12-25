import type { SettingStorage } from "../../audio/click-sounds-setting.ts";
import { parseChoices } from "./choices.parse.ts";
import { noChoices, type Choices } from "./conversation-steps.ts";

/**
 * What the Learner said about themselves in the first conversation. It never leaves this device. Injected
 * from the composition root (`router.tsx`) through the router context key `conversationStore`.
 */
export interface ConversationStore {
  read(): Choices;
  keep(choices: Choices): void;
}

export const conversationKey = "streetthai.first-conversation.v1";

/** Keeps the choices in the storage that `openStorage` returns, or until the app is closed when it is blocked. */
export function createConversationStore(openStorage: () => SettingStorage): ConversationStore {
  let kept: Choices | undefined;

  function readKept(): Choices {
    try {
      return parseChoices(openStorage().getItem(conversationKey));
    } catch {
      return noChoices;
    }
  }

  return {
    read: () => (kept ??= readKept()),
    keep(choices) {
      kept = choices;
      try {
        openStorage().setItem(conversationKey, JSON.stringify(choices));
      } catch {
        return;
      }
    },
  };
}
