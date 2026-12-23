import type { PhraseCard, Voice } from "@streetthai/content";
import { useRef, useState, type ReactNode } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { Button } from "../../components/ui/button.tsx";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../../components/ui/sheet.tsx";
import { VoiceChoice } from "../../components/voice-choice.tsx";
import { cn } from "../../lib/utils.ts";

export interface PhraseMoreSheetProps {
  card: PhraseCard;
  voice: Voice;
  onVoiceChange: (voice: Voice) => void;
  /** The voice of the Reply Variants, on a screen that plays them. */
  reply?: VoiceSetting;
}

export interface VoiceSetting {
  voice: Voice;
  onVoiceChange: (voice: Voice) => void;
}

/**
 * The More button of a Phrase Card and its sheet: Show to Local, which opens the Thai full screen, the
 * voice of the learner's line, in the exchange also the voice of the other person, and the Tip. A clip that plays goes on while the sheet is open. Closing
 * either sheet gives the focus back to the button, and Show to Local keeps it while it is open.
 */
export function PhraseMoreSheet({ card, voice, onVoiceChange, reply }: PhraseMoreSheetProps) {
  const [open, setOpen] = useState<"more" | "local" | undefined>(undefined);
  const button = useRef<HTMLButtonElement>(null);
  const { thai } = card.lines[voice];

  return (
    <>
      <Sheet open={open === "more"} onOpenChange={(next) => setOpen(next ? "more" : undefined)}>
        <SheetTrigger
          ref={button}
          render={<Button variant="ghost" className="size-11 rounded-full" />}
          aria-label="More"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5.5" fill="currentColor">
            <circle cx="5.5" cy="12" r="2" />
            <circle cx="12" cy="12" r="2" />
            <circle cx="18.5" cy="12" r="2" />
          </svg>
        </SheetTrigger>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          finalFocus={() => (open === "local" ? false : button.current)}
          className="@container mx-auto max-h-full w-full max-w-[560px] gap-0 overflow-y-auto overscroll-contain rounded-t-4xl pb-[max(40px,env(safe-area-inset-bottom,0px))] wrap-anywhere data-[side=bottom]:border-t-0"
        >
          <div className="flex items-center justify-between gap-3 pt-4 pr-3 pb-2 pl-4 @min-[320px]:pl-6">
            <SheetTitle className="text-ui-lg">More</SheetTitle>
            <SheetClose
              aria-label="Close"
              className="flex size-11 shrink-0 items-center justify-center rounded-full"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5.5" {...strokeIcon}>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </SheetClose>
          </div>
          <button type="button" onClick={() => setOpen("local")} className={rowClassName}>
            <RowIcon>
              <path d="M5 7V5h14v2M12 5v14M9 19h6" />
            </RowIcon>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="flex min-h-6 items-center justify-between gap-3 text-ui-md">
                Show to Local
                <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
              </span>
              <span lang="th" className="font-thai text-thai-lg">
                {thai}
              </span>
            </span>
          </button>
          <VoiceRow
            label={reply === undefined ? "Voice" : "Your voice"}
            voice={voice}
            onVoiceChange={onVoiceChange}
          />
          {reply !== undefined && <VoiceRow label="Their voice" {...reply} />}
          <div className={rowClassName}>
            <RowIcon>
              <circle cx="12" cy="12" r="9" />
              <path d="M12 11v5.5M12 7.75v.01" />
            </RowIcon>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="text-ui-md">Tip</p>
              <p className="text-ui-md text-muted-foreground">{card.tip}</p>
            </div>
          </div>
        </SheetContent>
      </Sheet>
      <Sheet open={open === "local"} onOpenChange={(next) => setOpen(next ? "local" : undefined)}>
        <SheetContent
          side="bottom"
          finalFocus={button}
          className="overflow-y-auto bg-background pt-[env(safe-area-inset-top,0px)] pr-[env(safe-area-inset-right,0px)] pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)] wrap-anywhere data-[side=bottom]:h-full data-[side=bottom]:border-t-0"
        >
          <SheetHeader className="px-6 pt-16">
            <SheetDescription>What it says</SheetDescription>
            <SheetTitle className="text-ui-lg font-medium">{card.meaning}</SheetTitle>
          </SheetHeader>
          <div className="mx-0 flex flex-1 flex-col gap-4 rounded-t-4xl bg-card px-6 pt-5 pb-8">
            <p className="text-ui-sm text-muted-foreground">In Thai</p>
            <p
              lang="th"
              data-slot="local-thai-full"
              className="my-auto text-center font-thai text-thai-xl text-card-foreground"
            >
              {thai}
            </p>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

interface VoiceRowProps extends VoiceSetting {
  label: string;
}

function VoiceRow({ label, voice, onVoiceChange }: VoiceRowProps) {
  return (
    <div className={cn(rowClassName, "items-center")}>
      <RowIcon>
        <circle cx="12" cy="8" r="3.75" />
        <path d="M5 20c.8-3.6 3.6-6 7-6s6.2 2.4 7 6" />
      </RowIcon>
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <span className="text-ui-md">{label}</span>
        <VoiceChoice label={label} voice={voice} onVoiceChange={onVoiceChange} />
      </div>
    </div>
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
      className="mt-px hidden size-5.5 shrink-0 @min-[320px]:block"
      {...strokeIcon}
    >
      {children}
    </svg>
  );
}

const rowClassName =
  "flex min-h-14 shrink-0 items-start gap-3.5 px-4 py-3 text-left text-popover-foreground @min-[320px]:px-6";

const strokeIcon = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
