import type { PhraseCard, VendorLine, Voice } from "@streetthai/content";
import { useCallback, useRef, useState, type ReactNode } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ShowThaiSheet, showThaiGutter } from "../../components/show-thai-sheet.tsx";
import { ThaiToShow } from "../../components/thai-to-show.tsx";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetHeader,
  BottomSheetTrigger,
} from "../../components/ui/bottom-sheet.tsx";
import { Sheet } from "../../components/ui/sheet.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { openerIn } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { OpensSounds, soundsTitle, useSoundsOpener } from "../sounds/sounds-link.tsx";
import { WordByWordRow, type LineLabel } from "./word-by-word-row.tsx";

export interface PhraseMoreSheetProps {
  card: PhraseCard;
  audio: AudioPlayer;
  /** Keeps whether Word by word is open. Without it the sheet has no such row. */
  memory?: StageMemory | undefined;
  /** The playback of the learner's own line, which Show to a local plays. */
  playback: ClipPlayback;
  voice: Voice;
  onVoiceChange: (voice: Voice) => void;
  /** The voice of the Reply Variants, for a card that has them. */
  reply?: VoiceSetting;
  /** The large line, which Word by word explains, for a card with more lines than the learner's own. */
  explained?: ExplainedLine;
}

export interface ExplainedLine extends LineLabel {
  line: VendorLine;
}

export interface VoiceSetting {
  voice: Voice;
  onVoiceChange: (voice: Voice) => void;
}

/**
 * The More button of a Phrase Card and its sheet: the line word by word, Show to a local, which opens the Thai full screen, the
 * voice of the learner's line, on a card with replies also the voice of the other person, and the Tip. A tap on
 * a voice switches it in place. A clip that plays goes on while the sheet is open. Closing either sheet
 * gives the focus back to the button, and Show to a local keeps it while it is open.
 */
export function PhraseMoreSheet({
  card,
  audio,
  memory,
  playback,
  voice,
  onVoiceChange,
  reply,
  explained,
}: PhraseMoreSheetProps) {
  const [open, setOpen] = useState<"more" | "local" | undefined>(undefined);
  const button = useRef<HTMLButtonElement>(null);
  const line = card.lines[voice];
  const sounds = useSoundsOpener(openerIn("more", card.id));
  const soundsRef = sounds?.ref;
  const buttonRef = useCallback(
    (element: HTMLButtonElement | null) => {
      button.current = element;
      soundsRef?.(element);
    },
    [soundsRef],
  );

  return (
    <>
      <BottomSheet
        open={open === "more"}
        onOpenChange={(next) => setOpen(next ? "more" : undefined)}
      >
        <BottomSheetTrigger ref={buttonRef} aria-label="More" className={iconButtonClassName}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5.5" fill="currentColor">
            <circle cx="5.5" cy="12" r="2" />
            <circle cx="12" cy="12" r="2" />
            <circle cx="18.5" cy="12" r="2" />
          </svg>
        </BottomSheetTrigger>
        <BottomSheetContent finalFocus={() => (open === "local" ? false : button.current)}>
          <BottomSheetHeader title="More" />
          {memory !== undefined && (
            <WordByWordRow
              line={explained?.line ?? line}
              label={explained}
              audio={audio}
              memory={memory}
              className={cn(rowClassName, pressClassName)}
              icon={
                <RowIcon>
                  <path d="M4 7h5M12 7h8M4 17h9M16 17h4" />
                </RowIcon>
              }
            />
          )}
          {sounds !== undefined && (
            <OpensSounds onClick={sounds.onClick} className={cn(rowClassName, pressClassName)}>
              <RowIcon>
                <path d="M3.5 15c2.5-7 5.5-7 8.5-1.5s5.5 5 8.5-3.5" />
              </RowIcon>
              <span className="min-w-0 flex-1">{soundsTitle}</span>
              <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
            </OpensSounds>
          )}
          <button
            type="button"
            onClick={() => setOpen("local")}
            className={cn(rowClassName, pressClassName)}
          >
            <RowIcon>
              <path d="M5 7V5h14v2M12 5v14M9 19h6" />
            </RowIcon>
            <span className="min-w-0 flex-1">Show to a local</span>
            <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
          </button>
          <VoiceRow
            label={reply === undefined ? "Voice" : "Your voice"}
            voice={voice}
            onVoiceChange={onVoiceChange}
          />
          {reply !== undefined && <VoiceRow label="Their voice" {...reply} />}
          <div className={cn(rowClassName, "items-start")}>
            <RowIcon>
              <circle cx="12" cy="12" r="9" />
              <path d="M12 11v5.5M12 7.75v.01" />
            </RowIcon>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p>Tip</p>
              <p className="text-ui-md text-muted-foreground">{card.tip}</p>
            </div>
          </div>
        </BottomSheetContent>
      </BottomSheet>
      <Sheet open={open === "local"} onOpenChange={(next) => setOpen(next ? "local" : undefined)}>
        <ShowThaiSheet
          title={asTitle(card.meaning)}
          playback={playback}
          clipSource={line.clip?.source}
          finalFocus={button}
        >
          <div
            className={cn(
              showThaiGutter,
              "flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain pt-4 wrap-anywhere",
            )}
          >
            <p className="text-ui-md text-muted-foreground">{asTitle(card.meaning)}</p>
            <div className="my-auto py-6">
              <ThaiToShow line={line} />
            </div>
          </div>
        </ShowThaiSheet>
      </Sheet>
    </>
  );
}

interface VoiceRowProps extends VoiceSetting {
  label: string;
}

function VoiceRow({ label, voice, onVoiceChange }: VoiceRowProps) {
  return (
    <button
      type="button"
      onClick={() => onVoiceChange(otherVoice[voice])}
      className={cn(rowClassName, pressClassName)}
    >
      <RowIcon>
        <circle cx="12" cy="8" r="3.75" />
        <path d="M5 20c.8-3.6 3.6-6 7-6s6.2 2.4 7 6" />
      </RowIcon>
      <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3">
        <span>{label}</span>{" "}
        <span className="text-ui-md text-muted-foreground">{voiceNames[voice]}</span>
      </span>
    </button>
  );
}

const otherVoice = { male: "female", female: "male" } as const satisfies Record<Voice, Voice>;

const voiceNames = { male: "Male", female: "Female" } as const satisfies Record<Voice, string>;

interface RowIconProps {
  children: ReactNode;
}

function RowIcon({ children }: RowIconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="hidden size-5.5 shrink-0 @min-[320px]:block"
      {...strokeIcon}
    >
      {children}
    </svg>
  );
}

const rowClassName =
  "flex min-h-14 shrink-0 items-center gap-3.5 px-4 py-2.5 text-left text-ui-lead text-popover-foreground @min-[320px]:px-6";

const pressClassName =
  "transition-colors duration-120 ease-settle select-none active:bg-foreground/6";

const strokeIcon = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
