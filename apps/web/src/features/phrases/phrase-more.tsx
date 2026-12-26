import type { PhraseCard, VendorLine, Voice } from "@streetthai/content";
import { useCallback, useRef, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { laterCode, WindowLater } from "../../components/window-later.tsx";
import { openerIn } from "../../lib/focus-return.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { useSoundsOpener } from "../sounds/sounds-link.tsx";
import type { MeaningsSetting } from "./meanings-setting.ts";
import type { LineLabel } from "./word-by-word-row.tsx";

export interface PhraseMoreProps {
  card: PhraseCard;
  audio: AudioPlayer;
  /** Keeps whether Hear each word is open. Without it the sheet has no such row. */
  memory?: StageMemory | undefined;
  /** Whether the meaning of each word stands under the large line. Without it the sheet has no such switch. */
  meanings?: MeaningsSetting | undefined;
  /** The playback of the learner's own line, which Show to a local plays. */
  playback: ClipPlayback;
  voice: Voice;
  onVoiceChange: (voice: Voice) => void;
  /** The voice of the Reply Variants, for a card that has them. */
  reply?: VoiceSetting;
  /** The large line, which Word meanings and Hear each word explain, for a card with more lines than the learner's own. */
  explained?: ExplainedLine;
}

export interface ExplainedLine extends LineLabel {
  line: VendorLine;
}

export interface VoiceSetting {
  voice: Voice;
  onVoiceChange: (voice: Voice) => void;
}

/** The More button of a Phrase Card. Its sheet loads once the page can be used. */
export function PhraseMore(props: PhraseMoreProps) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const sounds = useSoundsOpener(openerIn("more", props.card.id));
  const soundsRef = sounds?.ref;
  const buttonRef = useCallback(
    (element: HTMLButtonElement | null) => {
      button.current = element;
      soundsRef?.(element);
    },
    [soundsRef],
  );

  return (
    <WindowLater
      code={moreSheet}
      open={open}
      onOpenChange={setOpen}
      trigger={
        <button ref={buttonRef} type="button" aria-label="More" className={iconButtonClassName}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5.5" fill="currentColor">
            <circle cx="5.5" cy="12" r="2" />
            <circle cx="12" cy="12" r="2" />
            <circle cx="18.5" cy="12" r="2" />
          </svg>
        </button>
      }
    >
      {(MoreSheet, window) => (
        <MoreSheet {...props} {...window} button={button} onOpenSounds={sounds?.onClick} />
      )}
    </WindowLater>
  );
}

const moreSheet = laterCode(async () => (await import("./phrase-more-sheet.tsx")).PhraseMoreSheet);
