import type { PhraseLine } from "@streetthai/content";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError } from "../../components/play-button.tsx";
import { toneText, wordsOfLine } from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import { PlayGlyph } from "../steps/step-player.tsx";

export interface OwnLineProps {
  /** What the Learner says first, in their own voice. */
  line: PhraseLine;
  /** Whose line it is, such as "You say". */
  lead: string;
  /** What it means, which stands over it as the title. */
  said: string;
  audio: AudioPlayer;
  /** Sets it larger, as on a desktop. */
  onStage?: boolean;
  /** Stands it at the end of the page, where a crowded one has room, and says there whose line it is. */
  isLast?: boolean;
}

/**
 * The line of the Learner in Sound Spelling, quiet under its meaning once the answer was picked. A tap plays it,
 * so that the Learner hears what the answer belongs to. It goes to the end without a transition: the length of its
 * entrance would hold back the new place too, and the page would scroll before it has left.
 */
export function OwnLine({
  line,
  lead,
  said,
  audio,
  onStage = false,
  isLast = false,
}: OwnLineProps) {
  const playback = useClipPlayback({ audio, url: line.clip?.url });
  const isPlaying = playback.status === "playing";
  return (
    <div
      data-slot="own-line"
      className={cn(
        "shrink-0 transition-none motion-safe:animate-in motion-safe:duration-260 motion-safe:ease-settle motion-safe:fade-in-0",
        isLast && "order-last -mt-4 pb-1",
        onStage && "[@media(height>=45rem)]:pb-2",
      )}
    >
      <button
        type="button"
        aria-label={`Play your line: ${said}`}
        aria-pressed={isPlaying}
        disabled={line.clip === undefined}
        onClick={playback.toggle}
        className="-ml-2 flex min-h-11 max-w-full touch-control flex-wrap items-center gap-2 rounded-xl px-2 text-left transition-colors duration-120 hover:bg-muted active:bg-muted"
      >
        {isLast && (
          <span aria-hidden="true" className="text-ui-sm text-muted-foreground">
            {lead}
          </span>
        )}
        <PlayGlyph sounds={isPlaying} className="size-4.5 shrink-0" />
        <span
          aria-hidden="true"
          className={cn(
            "flex max-w-full flex-wrap gap-x-[0.4em] font-sound font-medium",
            onStage ? "text-ui-lead-lg" : "text-ui-lead",
          )}
        >
          {wordsOfLine(line.syllables).map((word, index) => (
            <span key={index} className="min-w-0">
              {word.map(({ soundSpelling, tone }, place) => (
                <span key={place} className={toneText[tone]}>
                  {place > 0 && <span className="text-muted-foreground">-</span>}
                  {soundSpelling}
                </span>
              ))}
            </span>
          ))}
        </span>
      </button>
      <p lang="th" className="sr-only">
        {line.thai}
      </p>
      <ClipError playback={playback} className="text-left" />
    </div>
  );
}
