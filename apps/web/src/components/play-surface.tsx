import type { ClipPlayback } from "../audio/use-clip-playback.ts";

export interface PlaySurfaceProps {
  playback: ClipPlayback;
  /** What the line means, in English. It names the button. */
  meaning: string;
  onPlay: () => void;
  /** The id of the element that spells the sound out for a screen reader. */
  describedBy?: string;
  /** Whether this is the chosen line of several. */
  current?: boolean;
}

/**
 * Makes a whole line of sound one Play button. Put it first in a `relative` box and let taps through
 * the content after it (`pointer-events-none relative`), so a link beside the words is never nested in
 * the button. A second tap stops the clip.
 */
export function PlaySurface({ playback, meaning, onPlay, describedBy, current }: PlaySurfaceProps) {
  return (
    <button
      type="button"
      data-practice=""
      aria-label={`Play: ${meaning}`}
      aria-pressed={playback.status === "playing"}
      aria-describedby={describedBy}
      aria-current={current}
      onClick={onPlay}
      className="absolute inset-0 rounded-3xl transition-colors duration-120 ease-settle select-none active:bg-tab-pill"
    />
  );
}
