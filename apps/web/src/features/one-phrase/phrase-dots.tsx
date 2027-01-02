import type { TopicPhrase } from "@streetthai/content";
import { useRouteContext } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetHeader,
  BottomSheetTrigger,
} from "../../components/ui/bottom-sheet.tsx";
import { takeEarlyTap } from "../../lib/early-tap.ts";
import { openerIn } from "../../lib/focus-return.ts";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";
import { cn } from "../../lib/utils.ts";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { ChangePoliteWord, PoliteWordInMenu } from "../learner/change-polite-word.tsx";
import type { ExplainedLine } from "../phrases/phrase-more-sheet.tsx";
import type { PhraseVoices } from "../phrases/phrase-voices.tsx";
import { TheirVoiceInMenu, otherVoice } from "../phrases/their-voice.tsx";
import { meantWords } from "../phrases/word-meanings.ts";
import { WordByWordRow } from "../phrases/word-by-word-row.tsx";
import {
  OpensSounds,
  soundsTitle,
  useSoundsOpener,
  type OpensSoundsProps,
} from "../sounds/sounds-link.tsx";

export interface PhraseDotsProps {
  card: TopicPhrase;
  voices: PhraseVoices;
  /** The large line, whose words the first row explains. */
  explained: ExplainedLine;
}

/** The three dots of a phrase on a phone: each word to hear, the two voices, the meanings, and how to read the sounds. */
export function PhraseDots({ card, voices, explained }: PhraseDotsProps) {
  const { audio } = useRouteContext({ from: "__root__" });
  const [open, setOpen] = useState<"more" | "polite" | undefined>(undefined);
  const button = useRef<HTMLButtonElement | null>(null);
  const sounds = useSoundsOpener(openerIn("more", card.id));
  const soundsRef = sounds?.ref;
  const keepButton = useCallback(
    (element: HTMLButtonElement | null) => {
      button.current = element;
      soundsRef?.(element);
    },
    [soundsRef],
  );
  useEffect(() => {
    if (takeEarlyTap(button.current)) setOpen("more");
  }, []);
  const { voice, onVoiceChange } = voices;
  return (
    <>
      <BottomSheet
        open={open === "more"}
        onOpenChange={(next) => setOpen(next ? "more" : undefined)}
      >
        <BottomSheetTrigger
          ref={keepButton}
          aria-label="More"
          className={cn(iconButtonClassName, "-mr-2.5")}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5.5" fill="currentColor">
            <circle cx="5.5" cy="12" r="2" />
            <circle cx="12" cy="12" r="2" />
            <circle cx="18.5" cy="12" r="2" />
          </svg>
        </BottomSheetTrigger>
        <BottomSheetContent
          finalFocus={() => (open === "more" || open === undefined ? button.current : false)}
        >
          <BottomSheetHeader title="More" />
          <HearEachWord explained={explained} className={rowClassName} />
          {card.replyVariants.length > 0 && <TheirVoice voices={voices} className={rowClassName} />}
          <button type="button" onClick={() => setOpen("polite")} className={rowClassName}>
            <PersonIcon />
            <PoliteWordInMenu voice={voice} />
            <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
          </button>
          {meantWords(explained.line).length > 0 && <MeaningsRow className={rowClassName} />}
          {sounds !== undefined && <SoundsRow onClick={sounds.onClick} className={rowClassName} />}
        </BottomSheetContent>
      </BottomSheet>
      <ChangePoliteWord
        isNear={open === "more"}
        open={open === "polite"}
        onOpenChange={(next) => setOpen(next ? "polite" : undefined)}
        finalFocus={button}
        audio={audio}
        chosen={voice}
        onChoose={onVoiceChange}
        sample={card}
      />
    </>
  );
}

export interface MoreRowProps {
  /** Its size and colours, as the sheet or the menu around it has them. */
  className: string;
}

export interface HearEachWordProps extends MoreRowProps {
  explained: ExplainedLine;
}

export function HearEachWord({ explained, className }: HearEachWordProps) {
  const { audio, stage } = useRouteContext({ from: "__root__" });
  return (
    <WordByWordRow
      line={explained.line}
      label={explained}
      audio={audio}
      memory={stage}
      className={className}
      icon={
        <RowIcon>
          <path d="M4.5 9.5v5h3.5l4.5 4v-13l-4.5 4zM16 9.5a3.5 3.5 0 0 1 0 5M18.5 7a7 7 0 0 1 0 10" />
        </RowIcon>
      }
    />
  );
}

export interface TheirVoiceProps extends MoreRowProps {
  voices: PhraseVoices;
}

/** Switches the voice of the answers in place. */
export function TheirVoice({
  voices: { replyVoice, onReplyVoiceChange },
  className,
}: TheirVoiceProps) {
  return (
    <button
      type="button"
      onClick={() => onReplyVoiceChange(otherVoice[replyVoice])}
      className={className}
    >
      <PersonIcon />
      <TheirVoiceInMenu voice={replyVoice} />
    </button>
  );
}

export interface MeaningsRowProps extends MoreRowProps {
  /** The key that turns them on and off too. */
  shortcut?: string;
}

/** Whether the meaning of each word stands under it, for every phrase. */
export function MeaningsRow({ shortcut, className }: MeaningsRowProps) {
  const { meaningsSetting } = useRouteContext({ from: "__root__" });
  const isOn = useDeviceSwitch(meaningsSetting);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label="Word meanings"
      aria-keyshortcuts={shortcut}
      onClick={() => meaningsSetting.set(!isOn)}
      className={className}
    >
      <RowIcon>
        <path d="M4 7h5M12 7h8M4 17h9M16 17h4" />
      </RowIcon>
      <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3">
        <span>Word meanings</span>{" "}
        <span className="flex items-center gap-2.5 text-ui-md text-muted-foreground">
          {isOn ? "On" : "Off"}
          {shortcut !== undefined && <KeyHint>{shortcut}</KeyHint>}
        </span>
      </span>
    </button>
  );
}

export interface SoundsRowProps extends MoreRowProps, Pick<OpensSoundsProps, "onClick"> {}

/** The way to "How to read the sounds". The button that opened the menu takes the focus on the way back. */
export function SoundsRow({ onClick, className }: SoundsRowProps) {
  return (
    <OpensSounds onClick={onClick} className={className}>
      <RowIcon>
        <path d="M3.5 15c2.5-7 5.5-7 8.5-1.5s5.5 5 8.5-3.5" />
      </RowIcon>
      <span className="min-w-0 flex-1">{soundsTitle}</span>
      <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
    </OpensSounds>
  );
}

export function PersonIcon() {
  return (
    <RowIcon>
      <circle cx="12" cy="8" r="3.75" />
      <path d="M5 20c.8-3.6 3.6-6 7-6s6.2 2.4 7 6" />
    </RowIcon>
  );
}

interface RowIconProps {
  children: ReactNode;
}

function RowIcon({ children }: RowIconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="hidden size-5.5 shrink-0 @min-[320px]:block"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

const rowClassName =
  "flex min-h-15 shrink-0 items-center gap-3.5 px-4 py-2.5 text-left text-ui-lead text-popover-foreground select-none transition-colors duration-120 ease-settle active:bg-foreground/6 @min-[320px]:px-6";
