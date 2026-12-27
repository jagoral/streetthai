import type { PhraseCard } from "@streetthai/content";
import { useRef, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { Chevron } from "../../components/chevron.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "../../components/ui/popover.tsx";
import { keepFocus } from "../../stage/stage-keys.ts";
import { ChangePoliteWord, PoliteWordInMenu } from "../learner/change-polite-word.tsx";
import type { PhraseVoices } from "./phrase-voices.tsx";
import { TheirVoiceInMenu, otherVoice } from "./their-voice.tsx";

export interface StageMoreProps {
  audio: AudioPlayer;
  card: PhraseCard;
  voices: PhraseVoices;
}

/**
 * The More button of a phrase on a desktop and its menu: the polite word, which opens a window of its own, and on a
 * card with replies the voice of the other person, which a click switches in place. A click leaves the focus where
 * it was, so that Space goes on to play the line, and a key brings it back to the button.
 */
export function StageMore({ audio, card, voices }: StageMoreProps) {
  const [open, setOpen] = useState<"menu" | "polite" | undefined>(undefined);
  const menu = useRef<HTMLDivElement>(null);
  const before = useRef<Element>(null);
  const back = () =>
    before.current instanceof HTMLElement && before.current !== document.body
      ? before.current
      : false;
  return (
    <>
      <Popover
        open={open === "menu"}
        onOpenChange={(next) => {
          if (next) before.current = document.activeElement;
          setOpen(next ? "menu" : undefined);
        }}
      >
        <PopoverTrigger
          aria-label="More"
          onMouseDown={keepFocus}
          className="stage-button flex w-11 items-center justify-center px-0! data-popup-open:bg-secondary"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5.5" fill="currentColor">
            <circle cx="5.5" cy="12" r="2" />
            <circle cx="12" cy="12" r="2" />
            <circle cx="18.5" cy="12" r="2" />
          </svg>
        </PopoverTrigger>
        <PopoverContent
          ref={menu}
          aria-label="More"
          initialFocus={(by) => (by === "keyboard" ? true : menu.current)}
          side="bottom"
          align="end"
          sideOffset={8}
          finalFocus={() => (open === "polite" ? false : back())}
          className="flex w-76 flex-col p-2 outline-none"
        >
          <button type="button" onClick={() => setOpen("polite")} className={rowClassName}>
            <PoliteWordInMenu voice={voices.voice} />
            <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
          </button>
          {card.replyVariants.length > 0 && (
            <button
              type="button"
              onClick={() => voices.onReplyVoiceChange(otherVoice[voices.replyVoice])}
              className={rowClassName}
            >
              <TheirVoiceInMenu voice={voices.replyVoice} />
            </button>
          )}
        </PopoverContent>
      </Popover>
      <ChangePoliteWord
        isNear={open === "menu"}
        open={open === "polite"}
        onOpenChange={(next) => setOpen(next ? "polite" : undefined)}
        finalFocus={back}
        audio={audio}
        chosen={voices.voice}
        onChoose={voices.onVoiceChange}
        sample={card}
      />
    </>
  );
}

const rowClassName =
  "flex min-h-12 items-center gap-3 rounded-2xl px-4 text-left text-ui-lead transition-colors duration-120 ease-settle hover:bg-muted";
