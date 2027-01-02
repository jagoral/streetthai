import type { WordLine } from "@streetthai/content";
import type { TalkVoice } from "../daily-talk/talk-voice.ts";
import { useLineVoice, type LineVoice } from "../daily-talk/use-line-voice.ts";

/** A voice that waits for a tap. */
export function useClipOnTap(voice: TalkVoice, line: WordLine): LineVoice {
  return useLineVoice({ line, voice, first: nothing, isHushed: false, onOver: ignore });
}

const nothing = [] as const;

function ignore(): void {}
