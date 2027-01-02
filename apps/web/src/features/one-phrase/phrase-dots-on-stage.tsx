import type { TopicPhrase } from "@streetthai/content";
import { useRouteContext } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "../../components/ui/popover.tsx";
import { openerIn } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import { keepFocus } from "../../stage/stage-keys.ts";
import { ChangePoliteWord, PoliteWordInMenu } from "../learner/change-polite-word.tsx";
import type { ExplainedLine } from "../phrases/phrase-more-sheet.tsx";
import type { PhraseVoices } from "../phrases/phrase-voices.tsx";
import { edgePillClassName } from "../lines/edge-pill.ts";
import { useSoundsOpener } from "../sounds/sounds-link.tsx";
import { meantWords } from "../phrases/word-meanings.ts";
import { HearEachWord, MeaningsRow, PersonIcon, SoundsRow, TheirVoice } from "./phrase-dots.tsx";

export interface PhraseDotsOnStageProps {
  card: TopicPhrase;
  voices: PhraseVoices;
  /** The large line, whose words the menu explains. */
  explained: ExplainedLine;
}

/**
 * The three dots of a phrase on a laptop. A click leaves the focus where it was, so that Space goes on to play the line,
 * and a key brings it back to the button.
 */
export function PhraseDotsOnStage({ card, voices, explained }: PhraseDotsOnStageProps) {
  const { audio } = useRouteContext({ from: "__root__" });
  const [open, setOpen] = useState<"menu" | "polite" | undefined>(undefined);
  const menu = useRef<HTMLDivElement>(null);
  const before = useRef<Element>(null);
  const sounds = useSoundsOpener(openerIn("more", card.id));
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
          ref={sounds?.ref}
          aria-label="More"
          onMouseDown={keepFocus}
          className={cn(edgePillClassName, "w-11 px-0 data-popup-open:bg-secondary")}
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
          data-stage-keys=""
          initialFocus={(by) => (by === "keyboard" ? true : menu.current)}
          side="bottom"
          align="end"
          sideOffset={8}
          finalFocus={() => (open === "polite" ? false : back())}
          className="@container flex max-h-(--available-height) w-88 flex-col overflow-y-auto p-2 outline-none"
        >
          {meantWords(explained.line).length > 0 && (
            <MeaningsRow shortcut="W" className={rowClassName} />
          )}
          <HearEachWord explained={explained} className={rowClassName} />
          {card.replyVariants.length > 0 && <TheirVoice voices={voices} className={rowClassName} />}
          <button type="button" onClick={() => setOpen("polite")} className={rowClassName}>
            <PersonIcon />
            <PoliteWordInMenu voice={voices.voice} />
            <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
          </button>
          {sounds !== undefined && <SoundsRow onClick={sounds.onClick} className={rowClassName} />}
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
  "flex min-h-12 shrink-0 items-center gap-3.5 rounded-2xl px-4 text-left text-ui-lead transition-colors duration-120 ease-settle hover:bg-muted";
