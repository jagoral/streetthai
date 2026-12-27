import type { PhraseCard, VendorLine, Voice } from "@streetthai/content";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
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
import { SwitchTrack } from "../../components/switch-track.tsx";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";
import { asTitle } from "../../lib/as-title.ts";
import { takeEarlyTap } from "../../lib/early-tap.ts";
import { openerIn } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { OpensSounds, soundsTitle, useSoundsOpener } from "../sounds/sounds-link.tsx";
import type { MeaningsSetting } from "./meanings-setting.ts";
import { meantWords } from "./word-meanings.ts";
import { WordByWordRow, type LineLabel } from "./word-by-word-row.tsx";
import { ChangePoliteWord, PoliteWordInMenu } from "../learner/change-polite-word.tsx";
import { inWholeNames } from "../../lib/in-whole-names.ts";

export interface PhraseMoreSheetProps {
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

/**
 * The More button of a Phrase Card and its sheet: the switch for the meanings, each word to
 * hear, Show to a local, which opens the Thai full screen, the polite word, which opens a sheet of its own, on a
 * card with replies also the voice of the other person, and the Tip. A tap on that voice switches it in place.
 * A clip that plays goes on while the sheet is open. Closing any of these sheets gives the focus back to the
 * button, and a sheet that a row opened keeps it while it is open. A tap on the button
 * before the app ran opens the sheet as soon as it runs.
 */
export function PhraseMoreSheet({
  card,
  audio,
  memory,
  meanings,
  playback,
  voice,
  onVoiceChange,
  reply,
  explained,
}: PhraseMoreSheetProps) {
  const [open, setOpen] = useState<"more" | "local" | "polite" | undefined>(undefined);
  const button = useRef<HTMLButtonElement>(null);
  const line = card.lines[voice];
  const large = explained?.line ?? line;
  const sounds = useSoundsOpener(openerIn("more", card.id));
  const soundsRef = sounds?.ref;
  const buttonRef = useCallback(
    (element: HTMLButtonElement | null) => {
      button.current = element;
      soundsRef?.(element);
    },
    [soundsRef],
  );
  useEffect(() => {
    if (takeEarlyTap(button.current)) setOpen("more");
  }, []);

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
        <BottomSheetContent
          finalFocus={() => (open === "more" || open === undefined ? button.current : false)}
        >
          <BottomSheetHeader title="More" />
          {meanings !== undefined && meantWords(large).length > 0 && (
            <MeaningsSwitch setting={meanings} />
          )}
          {memory !== undefined && (
            <WordByWordRow
              line={large}
              label={explained}
              audio={audio}
              memory={memory}
              className={cn(rowClassName, pressClassName)}
              icon={
                <RowIcon>
                  <path d="M4.5 9.5v5h3.5l4.5 4v-13l-4.5 4zM16 9.5a3.5 3.5 0 0 1 0 5M18.5 7a7 7 0 0 1 0 10" />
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
          {line.thai !== "" && (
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
          )}
          <button
            type="button"
            onClick={() => setOpen("polite")}
            className={cn(rowClassName, pressClassName)}
          >
            <PersonIcon />
            <PoliteWordInMenu voice={voice} />
            <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
          </button>
          {reply !== undefined && <TheirVoiceRow {...reply} />}
          <div className={cn(rowClassName, "items-start")}>
            <RowIcon>
              <circle cx="12" cy="12" r="9" />
              <path d="M12 11v5.5M12 7.75v.01" />
            </RowIcon>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p>Tip</p>
              <p className="text-ui-md text-muted-foreground">{inWholeNames(card.tip)}</p>
            </div>
          </div>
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

interface MeaningsSwitchProps {
  setting: MeaningsSetting;
}

function MeaningsSwitch({ setting }: MeaningsSwitchProps) {
  const isOn = useDeviceSwitch(setting);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      onClick={() => setting.set(!isOn)}
      className={cn(rowClassName, pressClassName)}
    >
      <RowIcon>
        <path d="M4 7h5M12 7h8M4 17h9M16 17h4" />
      </RowIcon>
      <span className="min-w-0 flex-1">Word meanings</span>
      <SwitchTrack isOn={isOn} />
    </button>
  );
}

function TheirVoiceRow({ voice, onVoiceChange }: VoiceSetting) {
  return (
    <button
      type="button"
      onClick={() => onVoiceChange(otherVoice[voice])}
      className={cn(rowClassName, pressClassName)}
    >
      <PersonIcon />
      <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3">
        <span>Their voice</span>{" "}
        <span className="text-ui-md text-muted-foreground">{voiceNames[voice]}</span>
      </span>
    </button>
  );
}

const otherVoice = { male: "female", female: "male" } as const satisfies Record<Voice, Voice>;

const voiceNames = { male: "Male", female: "Female" } as const satisfies Record<Voice, string>;

function PersonIcon() {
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
