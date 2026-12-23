import { useEffect, useRef, useState, type RefObject } from "react";
import { ClipPlaybackError, type AudioPlayer } from "../audio/audio-player.ts";

export interface PlayButtonProps {
  url: string;
  audio: AudioPlayer;
  label: string;
  autoPlay?: boolean;
}

/**
 * The filled round Play button for one Audio Clip. While the clip plays it shows a stop glyph and
 * `aria-pressed="true"` (its name stays the same), and a second tap stops it. Changing the clip or
 * leaving the screen stops it too. A clip that cannot load says so under the button until the next
 * try. With `autoPlay` the clip starts as soon as the button shows.
 */
export function PlayButton({ url, audio, label, autoPlay = false }: PlayButtonProps) {
  const [playback, setPlayback] = useState<Playback>("idle");
  const playing = playback === "playing";
  const run = useRef(0);

  useEffect(() => {
    if (autoPlay) startClip(audio, url, run, setPlayback);
    return () => {
      run.current += 1;
      audio.stop();
      setPlayback("idle");
    };
  }, [audio, url, autoPlay]);

  function toggle() {
    if (playing) {
      audio.stop();
      return;
    }
    startClip(audio, url, run, setPlayback);
  }

  return (
    <>
      <button
        type="button"
        aria-label={label}
        aria-pressed={playing}
        onClick={toggle}
        className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform active:scale-95"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6.5" fill="currentColor">
          {playing ? (
            <rect x="6.5" y="6.5" width="11" height="11" rx="2" />
          ) : (
            <path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z" />
          )}
        </svg>
      </button>
      {playback === "failed" && (
        <p role="alert" className="text-center text-ui-sm text-destructive">
          This clip didn't play. Check your connection and try again.
        </p>
      )}
    </>
  );
}

type Playback = "idle" | "playing" | "failed";

function startClip(
  audio: AudioPlayer,
  url: string,
  run: RefObject<number>,
  setPlayback: (playback: Playback) => void,
): void {
  run.current += 1;
  const thisRun = run.current;
  const settle = (playback: Playback) => {
    if (run.current === thisRun) setPlayback(playback);
  };
  setPlayback("playing");
  audio.play(url).then(
    () => settle("idle"),
    (error) => settle(error instanceof ClipPlaybackError ? "failed" : "idle"),
  );
}
