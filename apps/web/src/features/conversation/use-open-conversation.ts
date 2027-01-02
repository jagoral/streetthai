import { useRouteContext, useRouter } from "@tanstack/react-router";
import type { TopicPhrase, Voice } from "@streetthai/content";
import { otherVoice } from "../learner/other-voice.ts";
import type { WayIn } from "../about-you/conversation-store.ts";

export interface OpenConversation {
  readonly phrase: TopicPhrase;
  /** The voice of the Learner. The neighbour, who speaks first, has the other one. */
  readonly voice: Voice;
  readonly way: WayIn;
  /** The name of the control that takes the focus on the way back. */
  readonly opener: string;
}

/**
 * Opens the first line in a tap: the neighbour's clip starts there without sound, because phones let sound start
 * only in a tap. The answer is `false` when the page is not there, as without a network.
 */
export function useOpenConversation(): (options: OpenConversation) => Promise<boolean> {
  const { audio, conversationStore, focusReturn } = useRouteContext({ from: "__root__" });
  const router = useRouter();
  return async ({ phrase, voice, way, opener }) => {
    const url = phrase.lines[otherVoice(voice)].clip?.url;
    if (url !== undefined) audio.prepare(url);
    const matches = await router.preloadRoute({ to: "/hello" });
    if (matches === undefined || matches.some(({ status }) => status === "error")) {
      audio.stop();
      return false;
    }
    conversationStore.noteWayIn(way);
    focusReturn.opened(opener);
    void router.navigate({ to: "/hello", hash: "", hashScrollIntoView: false });
    return true;
  };
}
