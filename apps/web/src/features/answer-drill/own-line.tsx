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
  /** What it means, which stands over it as the title. */
  said: string;
  audio: AudioPlayer;
  /** Sets it larger, as on a desktop. */
  onStage?: boolean;
}

/**
 * The line of the Learner in Sound Spelling, quiet under its meaning once the answer was picked. A tap plays it,
 * so that the Learner hears what the answer belongs to. A low phone leaves it out, because there it would push the
 * words of the answer out of sight.
 */
export function OwnLine({ line, said, audio, onStage = false }: OwnLineProps) {
  const playback = useClipPlayback({ audio, url: line.clip?.url });
  const isPlaying = playback.status === "playing";
  return (
    <div
      data-slot="own-line"
      className={cn(
        "shrink-0 motion-safe:animate-in motion-safe:duration-260 motion-safe:ease-settle motion-safe:fade-in-0",
        !onStage && "[@media(height<43.5rem)]:hidden",
      )}
    >
      <button
        type="button"
        aria-label={`Play your line: ${said}`}
        aria-pressed={isPlaying}
        disabled={line.clip === undefined}
        onClick={playback.toggle}
        className="-ml-2 flex min-h-11 max-w-full touch-control items-center gap-2 rounded-xl px-2 text-left transition-colors duration-120 hover:bg-muted active:bg-muted"
      >
        <PlayGlyph sounds={isPlaying} className="size-4.5 shrink-0 text-muted-foreground" />
        <span
          aria-hidden="true"
          className={cn(
            "flex flex-wrap gap-x-[0.4em] font-sound font-medium",
            onStage ? "text-ui-lead-lg" : "text-ui-lead",
          )}
        >
          {wordsOfLine(line.syllables).map((word, index) => (
            <span key={index} className="whitespace-nowrap">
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
