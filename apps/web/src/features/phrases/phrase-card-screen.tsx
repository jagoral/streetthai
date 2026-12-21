import type { PhraseCard, PhraseLine, Voice } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { PlayButton } from "../../components/play-button.tsx";
import { PreviewAudioBadge } from "../../components/preview-audio-badge.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { Button } from "../../components/ui/button.tsx";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../../components/ui/sheet.tsx";
import { VoiceChoice } from "../../components/voice-choice.tsx";
import { DEFAULT_LEARNER_VOICE } from "../learner/use-learner-voice.ts";

export interface PhraseCardScreenProps {
  card: PhraseCard;
  audio: AudioPlayer;
  initialVoice?: Voice;
}

/**
 * The core ch.07 §1C Phrase Card, a pushed screen at least one screen tall: the meaning, the
 * learner's line as tone syllables, and the Tip, with no Thai script (ADR-0006). The player dock
 * plays the line in the chosen voice; the More sheet holds Show to Local.
 */
export function PhraseCardScreen({
  card,
  audio,
  initialVoice = DEFAULT_LEARNER_VOICE,
}: PhraseCardScreenProps) {
  const [overrideVoice, setOverrideVoice] = useState<Voice | undefined>(undefined);
  const voice = overrideVoice ?? initialVoice;
  const line = card.lines[voice];

  return (
    <ScreenFrame
      slot="phrase-card"
      header={
        <>
          <Link
            to="/phrases"
            className="flex min-h-11 items-center gap-0.5 rounded-full pr-2.5 pl-1 text-ui-md font-medium"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-5.5 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M15 6l-6 6 6 6" />
            </svg>
            Phrases
          </Link>
          <MoreSheet meaning={card.meaning} line={line} />
        </>
      }
      footerClassName="px-3"
      footer={
        <section
          aria-label="Player"
          className="flex flex-col items-center gap-3 rounded-4xl bg-card px-4 pt-3 pb-4"
        >
          <p className="text-ui-xs font-medium text-muted-foreground">Your line</p>
          {line.clip !== undefined && (
            <PlayButton url={line.clip.url} audio={audio} label="Play your line" />
          )}
          <div className="flex max-w-full flex-wrap items-center justify-center gap-2">
            <VoiceChoice voice={voice} onVoiceChange={setOverrideVoice} />
            {line.clip?.source === "preview" && <PreviewAudioBadge />}
          </div>
        </section>
      }
    >
      <div className="flex flex-1 flex-col justify-center px-6 py-6">
        <h1 className="pb-6 text-ui-lg font-medium">{card.meaning}</h1>
        <ToneSyllables syllables={line.syllables} />
        <p className="pt-6 text-ui-sm">
          <span className="font-medium">Tip:</span> {card.tip}
        </p>
      </div>
    </ScreenFrame>
  );
}

interface MoreSheetProps {
  meaning: string;
  line: PhraseLine;
}

function MoreSheet({ meaning, line }: MoreSheetProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [localOpen, setLocalOpen] = useState(false);

  return (
    <>
      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetTrigger
          render={<Button variant="ghost" size="icon" className="size-11 rounded-full" />}
          aria-label="More"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="currentColor">
            <circle cx="5" cy="12" r="1.8" />
            <circle cx="12" cy="12" r="1.8" />
            <circle cx="19" cy="12" r="1.8" />
          </svg>
        </SheetTrigger>
        <SheetContent
          side="bottom"
          className="max-h-dvh overflow-y-auto rounded-t-4xl data-[side=bottom]:border-t-0 pb-[max(16px,env(safe-area-inset-bottom,0px))] wrap-anywhere"
        >
          <SheetHeader className="pt-5 pr-16">
            <SheetTitle>More</SheetTitle>
          </SheetHeader>
          <div className="mx-4 flex flex-col rounded-3xl bg-muted px-2 pt-1 pb-4">
            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                setLocalOpen(true);
              }}
              className="flex flex-col gap-2 rounded-2xl px-2 pt-2.5 text-left text-foreground"
            >
              <span className="flex min-h-6 items-center justify-between gap-3 text-ui-md font-medium">
                Show to Local
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-4.5 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </span>
              <span lang="th" data-slot="local-thai" className="block font-thai text-thai-lg">
                {line.thai}
              </span>
            </button>
          </div>
        </SheetContent>
      </Sheet>
      <Sheet open={localOpen} onOpenChange={setLocalOpen}>
        <SheetContent
          side="bottom"
          className="top-0 overflow-y-auto bg-background pt-[env(safe-area-inset-top,0px)] pr-[env(safe-area-inset-right,0px)] pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)] wrap-anywhere data-[side=bottom]:h-dvh data-[side=bottom]:border-t-0"
        >
          <SheetHeader className="px-6 pt-16">
            <SheetDescription>What it says</SheetDescription>
            <SheetTitle className="text-ui-lg font-medium">{meaning}</SheetTitle>
          </SheetHeader>
          <div className="mx-0 flex flex-1 flex-col gap-4 rounded-t-4xl bg-card px-6 pt-5 pb-8">
            <p className="text-ui-sm text-muted-foreground">In Thai</p>
            <p
              lang="th"
              data-slot="local-thai-full"
              className="my-auto text-center font-thai text-thai-xl text-card-foreground"
            >
              {line.thai}
            </p>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
